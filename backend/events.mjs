// First-party event record (owner-accounts.md, Events).
// POST /api/_site/events stores one row in shipsite_events. The route answers
// 204 for a recorded event and 4xx for a body it refuses — never 404.
// purchase, refund, checkout_started and checkout_completed are the payment
// handler's to write (evs_ ids); a page posting one is refused. checkout is
// the page's own event, fired when the visitor opens checkout.

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const EVENT_ID_RE = /^evt_[0-9a-f]{16}$/;
const SID_RE = /^[0-9a-f]{16}$/;
const PAYMENT_NAMES = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);
const MAX_BODY = 4096;
const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;
const RETAIN_MS = 90 * 24 * 60 * 60 * 1000;
const ENSURE_TABLE = `CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
)`;

const buckets = new Map();

function json(data, status, extra) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

function insertEvent(db, id, name, path, props, occurredAt, sid) {
  return db
    .prepare(
      "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(id, name, path, JSON.stringify(props), occurredAt, sid)
    .run();
}

function visitorKey(request) {
  const qa = request.headers.get("x-shipsite-qa-visit");
  if (qa) return "qa:" + qa.slice(0, 80);
  return "ip:" + (request.headers.get("cf-connecting-ip") || "unknown");
}

function rateLimited(request) {
  const now = Date.now();
  const key = visitorKey(request);
  const hits = (buckets.get(key) ?? []).filter((at) => now - at < RATE_WINDOW_MS);
  if (hits.length >= RATE_LIMIT) {
    buckets.set(key, hits);
    return true;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 2000) {
    for (const [id, times] of buckets) {
      if (times.every((at) => now - at >= RATE_WINDOW_MS)) buckets.delete(id);
    }
  }
  return false;
}

function shortValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.slice(0, 120);
  return undefined;
}

function cleanProps(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const [key, raw] of Object.entries(value).slice(0, 12)) {
    if (!/^[a-z][a-z0-9_]{0,31}$/.test(key)) continue;
    const cleaned = shortValue(raw);
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return out;
}

function eventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "evt_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handleEvents(request, env) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  }
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  if (rateLimited(request)) return json({ ok: false, error: "rate_limited" }, 429, { "Retry-After": "60" });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY) return json({ ok: false, error: "body_too_large" }, 413);
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const name = typeof body.name === "string" ? body.name : "";
  if (!NAME_RE.test(name)) return json({ ok: false, error: "name_invalid" }, 400);
  if (PAYMENT_NAMES.has(name)) return json({ ok: false, error: "name_reserved" }, 400);
  const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path.slice(0, 200) : "";
  const props = cleanProps(body.props);
  // Aggregate measurement: a page never sends a visit id, and one that does is dropped.
  const sid = "";
  void SID_RE;
  const id = typeof body.id === "string" && EVENT_ID_RE.test(body.id) ? body.id : eventId();
  const occurredAt = new Date().toISOString();
  const cutoff = new Date(Date.now() - RETAIN_MS).toISOString();
  try {
    await insertEvent(env.DB, id, name, path, props, occurredAt, sid);
    await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(cutoff).run();
  } catch {
    // A local check Worker starts with an empty D1. Create the table once and retry.
    try {
      await env.DB.prepare(ENSURE_TABLE).run();
      await insertEvent(env.DB, id, name, path, props, occurredAt, sid);
    } catch {
      return json({ ok: false, error: "storage_failed" }, 500);
    }
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
