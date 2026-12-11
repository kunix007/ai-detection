// The site's own API, mounted by worker.mjs ahead of the static assets.
// Only what the pages call: the contact form's store and the plans the page sells.

import { TIERS } from "./plans.mjs";
import { handleEvents } from "./events.mjs";
import { ensureSchema } from "./schema.mjs";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function clean(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

async function handleContact(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const email = clean(body.email, 254);
  const message = clean(body.message, 5000);
  const name = clean(body.name, 120);
  if (!isEmail(email)) return json({ ok: false, error: "email_invalid" }, 400);
  if (message.length < 2) return json({ ok: false, error: "message_empty" }, 400);
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  // Rate limit per visitor: a sliding-hour count in D1, keyed on the QA visit
  // header when a probe sends one, else the visitor's address — never the
  // address alone when the header is present, so a probe behind a shared
  // address is counted as its own visitor.
  const RATE_LIMIT = 8;
  const visitorKey =
    request.headers.get("x-shipsite-qa-visit") || request.headers.get("cf-connecting-ip") || "";
  if (visitorKey) {
    try {
      await ensureSchema(env.DB);
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const row = await env.DB.prepare(
        "SELECT count, window_start FROM shipsite_contact_rate WHERE visitor_key = ? AND window_start >= ?"
      )
        .bind(visitorKey, since)
        .first();
      const seen = Number(row && row.count) || 0;
      if (seen >= RATE_LIMIT) return json({ ok: false, error: "rate_limited" }, 429);
      const bucketStart = new Date(
        Math.floor(Date.now() / (60 * 60 * 1000)) * 60 * 60 * 1000
      ).toISOString();
      if (row) {
        await env.DB.prepare("UPDATE shipsite_contact_rate SET count = count + 1 WHERE visitor_key = ? AND window_start >= ?")
          .bind(visitorKey, since)
          .run();
      } else {
        await env.DB.prepare(
          "INSERT INTO shipsite_contact_rate (visitor_key, window_start, count) VALUES (?, ?, 1)"
        )
          .bind(visitorKey, bucketStart)
          .run();
      }
    } catch {
      // A rate-limit failure never blocks the message; the insert below still tries.
    }
  }
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const id = "msg_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const createdAt = new Date().toISOString();
  try {
    await ensureSchema(env.DB);
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)"
    )
      .bind(id, "/contact/", JSON.stringify({ name, email, message }), createdAt)
      .run();
  } catch {
    return json({ ok: false, error: "storage_failed" }, 500);
  }
  return json({ ok: true, id });
}

// The offer's own proof: how many checks this site completed in the last
// seven days, counted from the rows its pages already write (backend/events.mjs,
// name "result"). Read-only, no visitor identity, no invented figure.
async function handleResultsCount(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  const requested = Number(new URL(request.url).searchParams.get("days"));
  const days = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 90) : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  try {
    await ensureSchema(env.DB);
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'result' AND occurred_at >= ? AND COALESCE(json_extract(props, '$.probe'), 0) != 1"
    )
      .bind(since)
      .first();
    const count = Number((row && row.n) || 0);
    return json({ ok: true, days, since, count });
  } catch {
    return json({ ok: false, error: "storage_failed" }, 500);
  }
}

function handlePlans() {
  return json({
    project: TIERS.project,
    currency: "usd",
    plans: TIERS.plans,
  });
}

function handleStatus(env) {
  const test = Boolean(env.PAYMENT_TEST_PRIVATE_KEY && env.PAYMENT_TEST_MERCHANT_ID);
  const live = Boolean(env.PAYMENT_PRIVATE_KEY && env.PAYMENT_MERCHANT_ID);
  const preview = String(env.SHIPSITE_ENVIRONMENT ?? "") === "preview" || !live;
  const bound = preview ? test : live;
  return json({
    keysBound: bound,
    mode: preview ? "test" : "live",
    project: env.SHIPSITE_PROJECT_ID ?? null,
    products: TIERS.plans.map((plan) => plan.id),
    salesOpen: false,
  });
}

export async function handleApi(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/api/contact" || path === "/api/_site/contact") return handleContact(request, env);
  if (path === "/api/pay/plans" || path === "/api/pay/plan") return handlePlans();
  if (path === "/api/pay/status") return handleStatus(env);
  if (path === "/api/_site/events") return handleEvents(request, env);
  if (path === "/api/_site/results") return handleResultsCount(request, env);
  return null;
}
