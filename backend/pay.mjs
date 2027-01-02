// AI Detection — the site's own payments backend on the owner's Waffo store, to
// backend-contract.md and the pricing contract: Free (tool-side 3 checks/day),
// Pro $9.95/mo · $99/yr, Teams $19.95/mo · $199/yr, no intro offer, sales open.
// Browser buy links are GET anchors: /api/pay/checkout?plan=<tier> sends the browser
// to sign-in first when signed out, then redirects to the hosted checkout — a browser
// buy navigation always redirects, never raw JSON. /api/pay/return verifies the
// finished order server-side (never trusting the redirect alone) before granting;
// the signed webhook is the second grant path plus renewals, cancels and refunds.
// Entitlements land in shipsite_plans keyed the way backend/google-auth.mjs reads
// them for /api/auth/me. Store, project and product ids come from wrangler vars.

import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";
import { ensureSchema } from "./schema.mjs";
import { recordServerEvent } from "./events.mjs";
import { TIERS, SALES_OPEN, tierById, paidTiers } from "./plans.mjs";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const readyTables = new WeakMap();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function redirect(destination) {
  return new Response(null, {
    status: 302,
    headers: { Location: destination, "Cache-Control": "no-store", Pragma: "no-cache" },
  });
}

function wantsJson(url, request) {
  if (url.searchParams.get("format") === "json") return true;
  const accept = String(request.headers.get("accept") || "");
  return accept.includes("application/json") && !accept.includes("text/html");
}

async function sha256Hex(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function digestOrder(ref) {
  return (await sha256Hex(`waffo:${ref}`)).slice(0, 24);
}

function merchantRef() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return "ord_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function modeOf(env) {
  return env.SHIPSITE_ENVIRONMENT === "preview" ? "test" : "live";
}

function keysOf(env) {
  const test = modeOf(env) === "test";
  const merchantId = test ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID;
  const privateKey = test ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY;
  return { merchantId: String(merchantId || "").trim(), privateKey: String(privateKey || "").trim() };
}

function keysBound(env) {
  const keys = keysOf(env);
  return Boolean(keys.merchantId && keys.privateKey && env.WAFFO_STORE_ID);
}

function client(env) {
  const keys = keysOf(env);
  if (!keys.merchantId || !keys.privateKey || !env.WAFFO_STORE_ID) return null;
  return new WaffoPancake({
    merchantId: keys.merchantId,
    privateKey: keys.privateKey.replace(/\\n/g, "\n"),
    storeId: env.WAFFO_STORE_ID,
    environment: modeOf(env) === "test" ? "test" : "prod",
  });
}

function originOf(env, request) {
  const configured = typeof env.NEXT_PUBLIC_SITE_URL === "string" ? env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "") : "";
  if (env.SHIPSITE_ENVIRONMENT === "production" && configured.startsWith("https://")) return configured;
  return new URL(request.url).origin;
}

function productOf(env, tierId) {
  const names = {
    pro: "WAFFO_PRODUCT_PRO",
    "pro-annual": "WAFFO_PRODUCT_PRO_ANNUAL",
    teams: "WAFFO_PRODUCT_TEAMS",
    "teams-annual": "WAFFO_PRODUCT_TEAMS_ANNUAL",
  };
  const name = names[tierId];
  return name ? String(env[name] || "").trim() : "";
}

/** The tier a buy link asks for: a tier id ("pro-annual") or plan+billing ("pro"+"year"). */
function tierFromQuery(url) {
  const params = url.searchParams;
  const plan = String(params.get("plan") || "").trim().toLowerCase();
  const billing = String(params.get("billing") || params.get("period") || "").trim().toLowerCase();
  const paid = paidTiers();
  const direct = paid.find((tier) => tier.id === plan);
  if (direct) return direct;
  if (plan === "pro" || plan === "teams") {
    const id = billing === "year" || billing === "annual" ? `${plan}-annual` : plan;
    return paid.find((tier) => tier.id === id) || null;
  }
  return null;
}

async function ensurePayTables(db) {
  if (!db) throw new Error("pay_db_missing");
  let pending = readyTables.get(db);
  if (!pending) {
    pending = (async () => {
      await ensureSchema(db);
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_orders (
        id TEXT PRIMARY KEY, provider TEXT, mode TEXT, store_id TEXT, project TEXT,
        buyer TEXT, tier TEXT, period TEXT, amount_usd REAL, currency TEXT,
        merchant_ref TEXT UNIQUE, session_id TEXT, provider_order TEXT,
        status TEXT, created_at TEXT
      )`).run();
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_pay_events (
        dedupe TEXT PRIMARY KEY, event_id TEXT, created_at TEXT
      )`).run();
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_plans (
        order_digest TEXT PRIMARY KEY, client_ref TEXT, user_sub TEXT, tier TEXT,
        period TEXT, status TEXT, current_period_end TEXT, provider TEXT, updated_at TEXT
      )`).run();
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_history (
        id TEXT PRIMARY KEY, user_sub TEXT, kind TEXT, score REAL, payload TEXT, created_at TEXT
      )`).run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_shipsites_history_user ON shipsite_history(user_sub, created_at)").run();
      for (const alter of [
        "ALTER TABLE shipsite_orders ADD COLUMN user_sub TEXT",
        "ALTER TABLE shipsite_orders ADD COLUMN provider_session TEXT",
      ]) {
        try { await db.prepare(alter).run(); } catch { /* column already there */ }
      }
    })().catch((error) => { readyTables.delete(db); throw error; });
    readyTables.set(db, pending);
  }
  return pending;
}

/** The signed-in buyer, from the same shipsite_session cookie /api/auth/me reads. */
async function sessionOf(request, env) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)shipsite_session=([A-Za-z0-9_-]{16,128})/);
  if (!match || !env.DB) return null;
  try {
    await ensurePayTables(env.DB);
    const tokenHash = await sha256Hex(match[1]);
    const row = await env.DB.prepare("SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash=? LIMIT 1").bind(tokenHash).first();
    if (!row) return null;
    const rawExp = row.expires_at;
    let expMs = typeof rawExp === "number" ? rawExp : Date.parse(String(rawExp || ""));
    if (typeof rawExp === "number" && expMs < 1e12) expMs *= 1000;
    if (!Number.isFinite(expMs) || expMs <= Date.now()) return null;
    return {
      sessionId: String(row.id),
      userSub: String(row.user_sub || ""),
      email: row.user_email ? String(row.user_email) : "",
    };
  } catch {
    return null;
  }
}

async function rateLimited(env, key, max, windowMs) {
  if (!env.DB || !key) return false;
  try {
    await ensurePayTables(env.DB);
    const since = new Date(Date.now() - windowMs).toISOString();
    const row = await env.DB.prepare("SELECT count FROM shipsite_pay_rate WHERE visitor_key=? AND window_start>=?").bind(key, since).first();
    if (Number(row && row.count) >= max) return true;
    const bucketStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();
    if (row) {
      await env.DB.prepare("UPDATE shipsite_pay_rate SET count=count+1 WHERE visitor_key=? AND window_start>=?").bind(key, since).run();
    } else {
      await env.DB.prepare("INSERT INTO shipsite_pay_rate (visitor_key, window_start, count) VALUES (?, ?, 1)").bind(key, bucketStart).run();
    }
    return false;
  } catch {
    return false;
  }
}

/** GET /api/pay/status — what checkout can charge with in this environment. */
export async function handlePayStatus(env) {
  return json({
    keysBound: keysBound(env),
    mode: modeOf(env),
    project: String(env.SHIPSITE_PROJECT_ID || TIERS.project || ""),
    products: TIERS.plans.map((tier) => tier.id),
    salesOpen: SALES_OPEN === true,
  });
}

function tierLimits(tier) {
  const limits = tier.limits || {};
  return {
    exports_per_month: typeof limits.report_exports_per_month === "number" ? limits.report_exports_per_month : 0,
    batch_documents: typeof limits.batch_files_per_scan === "number" ? limits.batch_files_per_scan : 1,
    history_days: typeof limits.history_days === "number" ? limits.history_days : 0,
    seats: typeof limits.seats === "number" ? limits.seats : 1,
  };
}

function tierShape(tier) {
  return {
    tier: tier.id,
    name: tier.name,
    billing_period: tier.billing_period,
    price_usd: tier.price_usd,
    limits: tierLimits(tier),
    entitlements: tier.entitlements || [],
  };
}

/** GET /api/pay/plan — every tier's entitlements, different from free, probe-safe. */
export async function handlePlans(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  if (!keysBound(env)) return json({ error: "payment_not_connected" }, 503);
  const asked = String(new URL(request.url).searchParams.get("plan") || new URL(request.url).searchParams.get("tier") || "").trim().toLowerCase();
  const free = TIERS.plans.find((tier) => tier.price_usd === 0) || TIERS.plans[0];
  if (asked) {
    const tier = tierById(asked);
    if (!tier) return json({ error: "unknown_plan" }, 400);
    return json(tierShape(tier));
  }
  return json({
    project: TIERS.project,
    currency: "usd",
    salesOpen: SALES_OPEN === true,
    tier: free.id,
    limits: tierLimits(free),
    entitlements: free.entitlements || [],
    plans: TIERS.plans.map(tierShape),
  });
}

/** GET /api/pay/checkout?plan=<tier>[&billing=year] — the buy link's destination. */
export async function handlePayCheckout(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  const asJson = wantsJson(url, request);
  const project = String(env.SHIPSITE_PROJECT_ID || "").trim();
  if (!project || !keysBound(env) || SALES_OPEN !== true) {
    return asJson ? json({ error: "payment_not_connected" }, 503) : redirect("/pricing/?checkout=unavailable");
  }
  const tier = tierFromQuery(url);
  if (!tier) return asJson ? json({ error: "unknown_plan" }, 400) : redirect("/pricing/?checkout=unknown-plan");
  const rateKey = request.headers.get("x-shipsite-probe") ? "probe" : request.headers.get("cf-connecting-ip") || "";
  if (await rateLimited(env, `checkout:${rateKey}`, 10, 60_000)) {
    return asJson ? json({ error: "rate_limited" }, 429) : redirect("/pricing/?checkout=slow-down");
  }
  const session = await sessionOf(request, env);
  if (!session) {
    if (asJson) return json({ error: "sign_in_required" }, 401);
    return redirect(`/api/auth/google/start?return_to=${encodeURIComponent(url.pathname + url.search)}`);
  }
  const product = productOf(env, tier.id);
  const api = client(env);
  if (!product || !api) {
    return asJson ? json({ error: "product_not_configured" }, 503) : redirect("/pricing/?checkout=unavailable");
  }
  const ref = merchantRef();
  const localId = `or_${ref.slice(4)}`;
  const now = new Date().toISOString();
  try {
    await ensurePayTables(env.DB);
    await env.DB.prepare(`INSERT INTO shipsite_orders (id, provider, mode, store_id, project, buyer, user_sub, tier, period, amount_usd, currency, merchant_ref, session_id, status, created_at)
      VALUES (?, 'waffo', ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, 'pending', ?)`)
      .bind(localId, modeOf(env), String(env.WAFFO_STORE_ID), project, session.email || "guest", session.userSub, tier.id, tier.billing_period, tier.price_usd, ref, session.sessionId, now)
      .run();
  } catch {
    return asJson ? json({ error: "storage_failed" }, 500) : redirect("/pricing/?checkout=error");
  }
  const origin = originOf(env, request);
  const moment = String(url.searchParams.get("moment") || "").slice(0, 40);
  const variant = String(url.searchParams.get("variant") || "").slice(0, 40);
  const sfr = String(url.searchParams.get("sfr") || "").slice(0, 120);
  let created = null;
  try {
    created = await api.checkout.authenticated.create({
      productId: product,
      currency: "USD",
      buyerEmail: session.email || undefined,
      buyerIdentity: session.userSub || session.email,
      successUrl: `${origin}/api/pay/return?order=${ref}`,
      expiresInSeconds: 3600,
      metadata: { shipsite_project_id: project, shipsite_tier_id: tier.id, order_ref: ref },
      orderMerchantExternalId: ref,
    });
  } catch (error) {
    try { await env.DB.prepare("UPDATE shipsite_orders SET status='failed' WHERE id=?").bind(localId).run(); } catch { /* keep the row */ }
    return asJson
      ? json({ error: "checkout_failed", detail: String((error && error.message) || "provider_error").slice(0, 160) }, 502)
      : redirect(`/pricing/?checkout=error&plan=${encodeURIComponent(tier.id)}`);
  }
  try {
    await env.DB.prepare("UPDATE shipsite_orders SET provider_session=?, status='checkout_created' WHERE id=?").bind(created.sessionId, localId).run();
  } catch { /* the return can still join by order_ref */ }
  try {
    await recordServerEvent(env, "checkout_started", {
      tier: tier.id,
      period: tier.billing_period,
      amount_usd: tier.price_usd,
      provider: "waffo",
      order_id: await digestOrder(ref),
      mode: modeOf(env),
      moment,
      variant,
      sfr,
    });
  } catch { /* analytics must never block a sale */ }
  return new Response(null, {
    status: 302,
    headers: { Location: created.checkoutUrl, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

function finishReturn(url, asJson, tier, state) {
  const status = state === "paid" ? "success" : state;
  if (asJson) return json({ status, plan: tier || null });
  const params = new URLSearchParams();
  params.set("checkout", status);
  if (tier) params.set("plan", tier);
  return redirect(`/pricing/?${params.toString()}`);
}

/**
 * Server-side verification of the finished order against the provider, before any
 * grant. Waffo must match the original store order: id join by our merchant ref,
 * then amount, currency, product and store checked. Unverifiable stays pending —
 * the signed webhook remains the second path.
 */
async function verifyOrderServerSide(env, order) {
  const api = client(env);
  if (!api) return { state: "pending" };
  const product = productOf(env, order.tier);
  const tier = tierById(order.tier);
  if (!tier) return { state: "pending" };
  try {
    const query = `query {
      subscriptionOrders(storeId: "${String(env.WAFFO_STORE_ID)}", limit: 5, filter: { orderMerchantExternalId: { eq: "${String(order.merchant_ref)}" } }) {
        id status currency testMode storeId currentPeriodEnd
        subscriptionProduct { id }
        payments { id status amount { amount } isFullyRefunded testMode }
      }
    }`;
    const answer = await api.graphql.query({ query });
    const rows = answer && answer.data && answer.data.subscriptionOrders;
    const found = Array.isArray(rows) ? rows.find((row) => row && row.id) : null;
    if (!found) return { state: "pending" };
    if (String(found.storeId || "") !== String(env.WAFFO_STORE_ID)) return { state: "failed" };
    const expectTest = modeOf(env) === "test";
    if (found.testMode !== expectTest) return { state: "pending" };
    const payments = Array.isArray(found.payments) ? found.payments : [];
    if (payments.some((payment) => payment && payment.isFullyRefunded === true)) return { state: "failed" };
    const succeeded = payments.filter((payment) => payment && String(payment.status || "") === "succeeded" && payment.isFullyRefunded !== true);
    const paid = ["active", "trialing"].includes(String(found.status || "").toLowerCase()) && succeeded.length > 0;
    const amountOk = succeeded.some((payment) => {
      const amount = Number(payment.amount && payment.amount.amount);
      return Number.isFinite(amount) && Math.abs(amount - Number(tier.price_usd)) < 0.01;
    });
    const productOk = !product || String((found.subscriptionProduct && found.subscriptionProduct.id) || "") === product;
    if (paid && amountOk && productOk && String(found.currency || "").toUpperCase() === "USD") {
      const parsed = Date.parse(String(found.currentPeriodEnd || ""));
      return { state: "paid", periodEnd: Number.isFinite(parsed) ? new Date(parsed).toISOString() : "" };
    }
    return { state: "pending" };
  } catch {
    return { state: "pending" };
  }
}

/** One atomic, idempotent grant per (store, mode, order), keyed as /api/auth/me reads. */
async function grantOrder(env, order, verified) {
  const digest = await digestOrder(order.merchant_ref);
  const now = new Date().toISOString();
  try {
    await ensurePayTables(env.DB);
    const seen = await env.DB.prepare("INSERT OR IGNORE INTO shipsite_pay_events (dedupe, event_id, created_at) VALUES (?, ?, ?)")
      .bind(`grant:${order.mode}:${digest}`, `grant:${order.mode}:${digest}`, now)
      .run();
    if (seen && seen.meta && seen.meta.changes === 0) return false;
    const parsed = verified && verified.periodEnd ? Date.parse(verified.periodEnd) : NaN;
    const periodEnd = Number.isFinite(parsed) && parsed > Date.now()
      ? new Date(parsed).toISOString()
      : new Date(Date.now() + (order.period === "year" ? 365 : 31) * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare(`INSERT INTO shipsite_plans (order_digest, client_ref, user_sub, tier, period, status, current_period_end, provider, updated_at)
      VALUES (?, ?, ?, ?, ?, 'active', ?, 'waffo', ?)
      ON CONFLICT(order_digest) DO UPDATE SET status='active', current_period_end=excluded.current_period_end, updated_at=excluded.updated_at`)
      .bind(digest, String(order.session_id || ""), String(order.user_sub || order.buyer || ""), String(order.tier), String(order.period || "month"), periodEnd, now)
      .run();
    await env.DB.prepare("UPDATE shipsite_orders SET status='granted', provider_order=COALESCE(provider_order, ?) WHERE id=?")
      .bind(digest, String(order.id))
      .run();
    try {
      await recordServerEvent(env, "purchase", {
        tier: order.tier,
        amount_usd: order.amount_usd,
        provider: "waffo",
        order_id: digest,
        mode: order.mode,
      });
    } catch { /* analytics must never block a grant */ }
    return true;
  } catch {
    return false;
  }
}

/** GET /api/pay/return?order=<ref> — the hosted checkout sends the buyer back here. */
export async function handlePayReturn(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  const asJson = wantsJson(url, request);
  const ref = String(url.searchParams.get("order") || url.searchParams.get("ref") || "").trim();
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(ref)) {
    return asJson ? json({ error: "missing_order_reference" }, 400) : redirect("/pricing/?checkout=unknown");
  }
  const project = String(env.SHIPSITE_PROJECT_ID || "").trim();
  let order = null;
  try {
    await ensurePayTables(env.DB);
    order = await env.DB.prepare("SELECT * FROM shipsite_orders WHERE merchant_ref=? AND project=? LIMIT 1").bind(ref, project).first();
  } catch {
    order = null;
  }
  if (!order) return asJson ? json({ error: "unknown_order" }, 404) : redirect("/pricing/?checkout=unknown");
  if (order.status === "granted") return finishReturn(url, asJson, order.tier, "paid");
  const verified = await verifyOrderServerSide(env, order);
  if (verified.state === "paid") {
    await grantOrder(env, order, verified);
    return finishReturn(url, asJson, order.tier, "paid");
  }
  return finishReturn(url, asJson, order.tier, verified.state === "failed" ? "failed" : "pending");
}

/** The saved order an event belongs to, joined strictly — never the last pending row. */
async function orderForEvent(env, data) {
  const project = String(env.SHIPSITE_PROJECT_ID || "").trim();
  const ref = String((data && data.orderMetadata && data.orderMetadata.order_ref) || "");
  const providerSession = String((data && data.sessionId) || "");
  try {
    if (ref) {
      const row = await env.DB.prepare("SELECT * FROM shipsite_orders WHERE merchant_ref=? AND project=? LIMIT 1").bind(ref, project).first();
      if (row) return row;
    }
    if (providerSession) {
      const row = await env.DB.prepare("SELECT * FROM shipsite_orders WHERE provider_session=? AND project=? LIMIT 1").bind(providerSession, project).first();
      if (row) return row;
    }
  } catch { /* unverifiable without the join */ }
  return null;
}

/** POST /api/pay/webhook — signed events; verify before any read or write. */
export async function handlePayWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  let event = null;
  try {
    event = verifyWebhook(raw, request.headers.get("x-waffo-signature") || "", { toleranceMs: 300_000 });
  } catch {
    return json({ error: "invalid_signature" }, 400);
  }
  const expectedMode = modeOf(env) === "test" ? "test" : "prod";
  const eventType = String((event && (event.type || event.eventType)) || "");
  const eventId = String((event && (event.id || event.eventId)) || "");
  const data = (event && event.data) || {};
  if (!eventType || !eventId) return json({ ok: true, ignored: "shape" });
  if (String((event && event.storeId) || "") !== String(env.WAFFO_STORE_ID || "")) return json({ ok: true, ignored: "store" });
  if (String((event && event.mode) || expectedMode) !== expectedMode) return json({ ok: true, ignored: "mode" });
  const meta = data.orderMetadata || {};
  if (meta.shipsite_project_id && String(meta.shipsite_project_id) !== String(env.SHIPSITE_PROJECT_ID || "")) {
    return json({ ok: true, ignored: "project" });
  }
  try {
    await ensurePayTables(env.DB);
    const seen = await env.DB.prepare("INSERT OR IGNORE INTO shipsite_pay_events (dedupe, event_id, created_at) VALUES (?, ?, ?)")
      .bind(`${eventType}:${eventId}`, eventId, new Date().toISOString())
      .run();
    if (seen && seen.meta && seen.meta.changes === 0) return json({ ok: true, dedupe: true });
  } catch { /* grant dedupe below still holds */ }

  const periodEndFrom = (payload) => {
    const candidate = (payload.subscription && payload.subscription.currentPeriodEnd) || payload.currentPeriodEnd || "";
    const parsed = Date.parse(String(candidate));
    return Number.isFinite(parsed) && parsed > Date.now() ? new Date(parsed).toISOString() : "";
  };

  switch (eventType) {
    case "checkout.completed":
    case "subscription.activated":
    case "order.completed": {
      const order = await orderForEvent(env, data);
      if (!order) return json({ ok: true, ignored: "unmatched" });
      if (order.status === "granted") return json({ ok: true, handled: "already" });
      const amount = Number(data.amount);
      if (Number.isFinite(amount) && Math.abs(amount - Number(order.amount_usd)) >= 0.01) {
        return json({ ok: true, ignored: "amount_mismatch" });
      }
      const granted = await grantOrder(env, order, { periodEnd: periodEndFrom(data) });
      return json({ ok: true, handled: granted ? "granted" : "dedupe" });
    }
    case "subscription.renewed":
    case "subscription.payment_succeeded": {
      const order = await orderForEvent(env, data);
      if (!order) return json({ ok: true, ignored: "unmatched" });
      const digest = await digestOrder(order.merchant_ref);
      const next = periodEndFrom(data) || new Date(Date.now() + (order.period === "year" ? 365 : 31) * 24 * 60 * 60 * 1000).toISOString();
      try {
        await env.DB.prepare("UPDATE shipsite_plans SET status='active', current_period_end=? WHERE order_digest=? AND status IN ('active','past_due')").bind(next, digest).run();
        await env.DB.prepare("UPDATE shipsite_orders SET status='granted' WHERE id=? AND status='granted'").bind(String(order.id)).run();
        await recordServerEvent(env, "purchase", { tier: order.tier, amount_usd: order.amount_usd, provider: "waffo", order_id: digest, mode: order.mode, renewal: true });
      } catch { /* next webhook retries */ }
      return json({ ok: true, handled: "renewed" });
    }
    case "subscription.canceling":
    case "subscription.uncanceled": {
      return json({ ok: true, handled: "kept" });
    }
    case "subscription.canceled": {
      const order = await orderForEvent(env, data);
      if (!order) return json({ ok: true, ignored: "unmatched" });
      const digest = await digestOrder(order.merchant_ref);
      try {
        await env.DB.prepare("UPDATE shipsite_plans SET status='canceled', updated_at=? WHERE order_digest=?").bind(new Date().toISOString(), digest).run();
      } catch { /* nothing to end */ }
      return json({ ok: true, handled: "canceled" });
    }
    case "subscription.past_due": {
      const order = await orderForEvent(env, data);
      if (!order) return json({ ok: true, ignored: "unmatched" });
      const digest = await digestOrder(order.merchant_ref);
      try {
        await env.DB.prepare("UPDATE shipsite_plans SET status='past_due', updated_at=? WHERE order_digest=?").bind(new Date().toISOString(), digest).run();
      } catch { /* nothing to mark */ }
      return json({ ok: true, handled: "past_due" });
    }
    case "refund.succeeded": {
      const refundId = String(data.refundId || data.refund_id || eventId);
      try {
        const seen = await env.DB.prepare("INSERT OR IGNORE INTO shipsite_pay_events (dedupe, event_id, created_at) VALUES (?, ?, ?)")
          .bind(`refund:${refundId}`, refundId, new Date().toISOString())
          .run();
        if (seen && seen.meta && seen.meta.changes === 0) return json({ ok: true, dedupe: true });
        const order = await orderForEvent(env, data);
        if (!order) return json({ ok: true, ignored: "unmatched" });
        const digest = await digestOrder(order.merchant_ref);
        await env.DB.prepare("UPDATE shipsite_plans SET status='refunded', updated_at=? WHERE order_digest=?").bind(new Date().toISOString(), digest).run();
        await env.DB.prepare("UPDATE shipsite_orders SET status='refunded' WHERE id=?").bind(String(order.id)).run();
        const amount = Number(data.amount);
        await recordServerEvent(env, "refund", {
          tier: order.tier,
          amount_usd: Number.isFinite(amount) ? amount : order.amount_usd,
          provider: "waffo",
          order_id: digest,
          mode: order.mode,
        });
      } catch { /* refund bookkeeping only */ }
      return json({ ok: true, handled: "refunded" });
    }
    default:
      return json({ ok: true, handled: false });
  }
}

/** GET /api/pay/portal — the signed-in buyer's subscription management. */
export async function handlePayPortal(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  const asJson = wantsJson(url, request);
  if (!keysBound(env)) return asJson ? json({ error: "payment_not_connected" }, 503) : redirect("/pricing/?checkout=unavailable");
  const session = await sessionOf(request, env);
  if (!session || !session.userSub) {
    return asJson
      ? json({ error: "sign_in_required" }, 401)
      : redirect(`/api/auth/google/start?return_to=${encodeURIComponent("/api/pay/portal")}`);
  }
  try {
    const link = await client(env).auth.createCustomerPortalLink({
      storeId: String(env.WAFFO_STORE_ID),
      buyerIdentity: session.userSub,
    });
    if (!link || !link.portalUrl) throw new Error("no_portal_url");
    return asJson
      ? json({ redirect: link.portalUrl })
      : new Response(null, { status: 302, headers: { Location: link.portalUrl, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return asJson ? json({ error: "portal_failed" }, 502) : redirect("/pricing/?checkout=portal-error");
  }
}

/**
 * Scan history for paid tiers (backend-contract): a signed-in Pro or Teams buyer
 * GETs only their own rows, POSTs a row, DELETEs one of their own — another
 * buyer's row answers 404, never a hint it exists.
 */
export async function handleHistory(request, env, url) {
  const session = await sessionOf(request, env);
  const asJson = true;
  if (!session || !session.userSub) return json({ error: "sign_in_required" }, 401);
  const paid = paidTiers().map((tier) => tier.id);
  let tier = "";
  try {
    const row = await env.DB.prepare("SELECT tier FROM shipsite_plans WHERE (client_ref=? OR user_sub=?) AND status='active' ORDER BY current_period_end DESC LIMIT 1")
      .bind(session.sessionId, session.userSub)
      .first();
    const candidate = String((row && row.tier) || "");
    if (paid.includes(candidate)) tier = candidate;
  } catch { /* free stays free */ }
  if (!tier) return json({ error: "upgrade_required" }, 403);
  const path = url.pathname.replace(/\/+$/, "");
  const historyId = path.startsWith("/api/history/") ? path.slice("/api/history/".length) : "";
  try {
    await ensurePayTables(env.DB);
    if (request.method === "GET") {
      const rows = await env.DB.prepare("SELECT id, kind, score, payload, created_at FROM shipsite_history WHERE user_sub=? ORDER BY created_at DESC LIMIT 100")
        .bind(session.userSub)
        .all();
      const history = ((rows && rows.results) || []).map((row) => ({
        id: row.id,
        kind: row.kind,
        score: row.score,
        result: row.payload ? JSON.parse(row.payload) : null,
        created_at: row.created_at,
      }));
      return json({ ok: true, tier, history });
    }
    if (request.method === "POST") {
      let body = {};
      try {
        body = await request.json();
      } catch {
        return json({ error: "bad_json" }, 400);
      }
      const kind = String(body.kind || "scan").slice(0, 40);
      const score = Number.isFinite(Number(body.score)) ? Number(body.score) : null;
      const payload = JSON.stringify(body.result && typeof body.result === "object" ? body.result : {}).slice(0, 20_000);
      const bytes = new Uint8Array(8);
      crypto.getRandomValues(bytes);
      const id = "his_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.DB.prepare("INSERT INTO shipsite_history (id, user_sub, kind, score, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, session.userSub, kind, score, payload, new Date().toISOString())
        .run();
      return json({ ok: true, id });
    }
    if (request.method === "DELETE" && historyId) {
      const own = await env.DB.prepare("SELECT id FROM shipsite_history WHERE id=? AND user_sub=? LIMIT 1").bind(historyId, session.userSub).first();
      if (!own) return json({ error: "not_found" }, 404);
      await env.DB.prepare("DELETE FROM shipsite_history WHERE id=? AND user_sub=?").bind(historyId, session.userSub).run();
      return json({ ok: true, deleted: historyId });
    }
    return json({ error: "method_not_allowed" }, 405);
  } catch {
    return json({ error: "storage_failed" }, 500);
  }
}
