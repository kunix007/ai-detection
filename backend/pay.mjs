// Checkout and payment webhook (owner-accounts.md, Payments + Events).
// public_sales is false, so nobody can buy: checkout answers sales_paused and
// writes nothing. When sales open, a created checkout writes checkout_started
// and a verified payment writes checkout_completed plus purchase. A verified
// refund writes refund. Each server row uses an evs_ id. Pages never send
// those names.

import { WaffoPancake } from "@waffo/pancake-ts";
import { ensureSchema } from "./schema.mjs";
import { recordServerEvent } from "./events.mjs";

const PROVIDER = "waffo";
const PROJECT_ID = "prj_a9d29b75-4db";
const SALES_OPEN = false;

const PLANS = {
  pro: { amountUsd: 9.95, period: "month" },
  "pro-annual": { amountUsd: 99, period: "year" },
  studio: { amountUsd: 19.95, period: "month" },
  "studio-annual": { amountUsd: 199, period: "year" },
};

const ORDERS = `CREATE TABLE IF NOT EXISTS shipsite_orders (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  mode TEXT NOT NULL,
  store_id TEXT NOT NULL,
  project TEXT NOT NULL,
  buyer TEXT NOT NULL,
  tier TEXT NOT NULL,
  period TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  currency TEXT NOT NULL,
  merchant_ref TEXT NOT NULL UNIQUE,
  session_id TEXT,
  provider_order TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
)`;

const PAY_EVENTS = `CREATE TABLE IF NOT EXISTS shipsite_pay_events (
  dedupe TEXT PRIMARY KEY,
  event_id TEXT,
  created_at TEXT NOT NULL
)`;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function modeOf(env) {
  return env.SHIPSITE_ENVIRONMENT === "preview" ? "test" : "live";
}

function keysOf(env) {
  const test = modeOf(env) === "test";
  return {
    apiKey: test ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY,
    merchantId: test ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID,
  };
}

function client(env) {
  const { apiKey, merchantId } = keysOf(env);
  if (!apiKey || !merchantId || !env.WAFFO_STORE_ID) return null;
  return new WaffoPancake({
    apiKey,
    merchantId,
    storeId: env.WAFFO_STORE_ID,
    environment: modeOf(env),
  });
}

function originOf(request, env) {
  const configured = typeof env.NEXT_PUBLIC_SITE_URL === "string" ? env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "") : "";
  if (env.SHIPSITE_ENVIRONMENT === "production" && configured.startsWith("https://")) return configured;
  return new URL(request.url).origin;
}

function hex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function orderId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return "ord_" + hex(bytes);
}

function merchantRef() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return "mref_" + hex(bytes);
}

async function digestOrder(value) {
  const raw = new TextEncoder().encode(String(value));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
  let out = "";
  for (const byte of hash) out += String.fromCharCode(byte);
  return btoa(out).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

const MOMENTS = new Set(["wait", "limit", "result", "export", "return", "page"]);

function plainToken(value, max = 40) {
  const text = typeof value === "string" ? value : "";
  return /^[a-z0-9][a-z0-9_.-]{0,39}$/.test(text) && text.length <= max ? text : "";
}

function checkoutMeta(url) {
  const moment = url.searchParams.get("moment") || "";
  return {
    offer: plainToken(url.searchParams.get("offer")),
    variant: plainToken(url.searchParams.get("variant")),
    moment: MOMENTS.has(moment) ? moment : "",
    ref: /^[0-9a-f]{16}$/.test(url.searchParams.get("sfr") || "") ? url.searchParams.get("sfr") : "",
  };
}

function isProbe(request) {
  return request.headers.get("x-shipsite-probe") === "1";
}

function buyerOf(request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)shipsite_sid=([0-9a-f]{16})/);
  return match ? match[1] : "guest";
}

function projectOf(env) {
  return env.SHIPSITE_PROJECT_ID || PROJECT_ID;
}

function productOf(order) {
  return order.productId || order.product_id || order.priceId || order.price_id || "";
}

async function ensurePayTables(db) {
  await ensureSchema(db);
  await db.batch([db.prepare(ORDERS), db.prepare(PAY_EVENTS)]);
}

export function handlePayStatus(env) {
  const { apiKey, merchantId } = keysOf(env);
  return json({
    keysBound: Boolean(apiKey && merchantId),
    mode: modeOf(env),
    project: projectOf(env),
    products: Object.keys(PLANS),
    salesOpen: SALES_OPEN,
  });
}

/** POST /api/pay/checkout. Persist the order, create the session, then write checkout_started. */
export async function handlePayCheckout(request, env) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  }
  if (!SALES_OPEN) return json({ ok: false, error: "sales_paused", salesOpen: false }, 403);
  const pancake = client(env);
  if (!pancake || !env.DB) return json({ ok: false, error: "not_configured" }, 503);
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const tier = typeof body.tier === "string" ? body.tier : "";
  const plan = PLANS[tier];
  if (!plan) return json({ ok: false, error: "tier_unknown" }, 400);
  const origin = originOf(request, env);
  const id = orderId();
  const ref = merchantRef();
  const buyer = buyerOf(request);
  const now = new Date().toISOString();
  const url = new URL(request.url);
  const meta = checkoutMeta(url);
  const probe = isProbe(request);
  const test = modeOf(env) === "test";
  await ensurePayTables(env.DB);
  await env.DB.prepare(
    `INSERT INTO shipsite_orders
      (id, provider, mode, store_id, project, buyer, tier, period, amount_usd, currency, merchant_ref, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, 'pending', ?)`
  )
    .bind(id, PROVIDER, modeOf(env), env.WAFFO_STORE_ID, projectOf(env), buyer, tier, plan.period, plan.amountUsd, ref, now)
    .run();
  let session;
  try {
    session = await pancake.checkout.anonymous.create({
      successUrl: origin + "/pricing/?checkout=success",
      cancelUrl: origin + "/pricing/?checkout=cancel",
      metadata: {
        shipsite_project_id: projectOf(env),
        shipsite_tier_id: tier,
        shipsite_plan: tier,
        merchant_ref: ref,
        ...(meta.offer ? { shipsite_offer: meta.offer } : {}),
        ...(meta.variant ? { shipsite_variant: meta.variant } : {}),
        ...(meta.moment ? { shipsite_moment: meta.moment } : {}),
        ...(meta.ref ? { shipsite_ref: meta.ref } : {}),
      },
    });
  } catch {
    await recordServerEvent(env, "checkout_error", {
      reason: "other",
      ...(probe ? { probe: 1 } : {}),
      ...(test ? { test: true } : {}),
    });
    return json({ ok: false, error: "checkout_failed" }, 502);
  }
  const sessionId = String(session.id || session.sessionId || "");
  const providerOrder = String(session.orderId || session.order_id || sessionId);
  if (!providerOrder) {
    await recordServerEvent(env, "checkout_error", {
      reason: "other",
      ...(probe ? { probe: 1 } : {}),
      ...(test ? { test: true } : {}),
    });
    return json({ ok: false, error: "checkout_failed" }, 502);
  }
  const orderDigest = await digestOrder(providerOrder);
  await env.DB.prepare("UPDATE shipsite_orders SET session_id = ?, provider_order = ? WHERE id = ? AND merchant_ref = ?")
    .bind(sessionId, orderDigest, id, ref)
    .run();
  const version = typeof env.SHIPSITE_EVENT_VERSION === "string" ? env.SHIPSITE_EVENT_VERSION.slice(0, 80) : "";
  await recordServerEvent(env, "checkout_started", {
    plan_id: tier,
    provider: PROVIDER,
    order_id: orderDigest,
    ...(meta.offer ? { offer_id: meta.offer } : {}),
    ...(meta.variant ? { variant: meta.variant } : {}),
    ...(meta.moment ? { moment: meta.moment } : {}),
    ...(meta.ref ? { ref: meta.ref } : {}),
    ...(probe ? { probe: 1 } : {}),
    ...(version ? { site_version_id: version } : {}),
  });
  const checkoutUrl = session.url || session.checkoutUrl;
  if (!checkoutUrl) return json({ ok: false, error: "checkout_failed" }, 502);
  return json({ ok: true, url: checkoutUrl });
}

/** POST /api/pay/webhook. Verify, match this project's saved order, then write once. */
export async function handlePayWebhook(request, env) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  }
  const pancake = client(env);
  if (!pancake || !env.DB) return json({ ok: false, error: "not_configured" }, 503);
  const raw = await request.text();
  let event;
  try {
    event = await pancake.webhooks.verify(raw, request.headers);
  } catch {
    return json({ ok: false, error: "signature_invalid" }, 400);
  }
  const kind = event.type === "payment.succeeded" ? "purchase" : event.type === "payment.refunded" ? "refund" : "";
  if (!kind) return json({ ok: true, ignored: true });
  const order = event.data && typeof event.data === "object" ? event.data : {};
  const rawOrder = String(order.id || order.orderId || "");
  const ref = String(order.merchantOrderId || order.merchant_ref || order.metadata?.merchant_ref || "");
  if (!rawOrder && !ref) return json({ ok: true, ignored: true });
  const orderDigest = rawOrder ? await digestOrder(rawOrder) : "";
  await ensurePayTables(env.DB);
  const saved = ref
    ? await env.DB.prepare("SELECT tier, amount_usd, project, merchant_ref, provider_order FROM shipsite_orders WHERE merchant_ref = ?").bind(ref).first()
    : await env.DB.prepare("SELECT tier, amount_usd, project, merchant_ref, provider_order FROM shipsite_orders WHERE provider = ? AND provider_order = ?").bind(PROVIDER, orderDigest).first();
  if (!saved || saved.project !== projectOf(env)) return json({ ok: true, ignored: true });
  const orderIdValue = String(saved.provider_order || orderDigest);
  if (!orderIdValue) return json({ ok: true, ignored: true });
  const refundKey = kind === "refund" ? await digestOrder(String(order.refundId || orderIdValue)) : orderIdValue;
  const dedupe = kind + ":" + refundKey;
  const seen = await env.DB.prepare("SELECT dedupe FROM shipsite_pay_events WHERE dedupe = ?").bind(dedupe).first();
  if (seen) return json({ ok: true, duplicate: true });
  const meta = order.metadata && typeof order.metadata === "object" ? order.metadata : {};
  const offer = plainToken(meta.shipsite_offer);
  const variant = plainToken(meta.shipsite_variant);
  const moment = MOMENTS.has(meta.shipsite_moment) ? meta.shipsite_moment : "";
  const attr = plainToken(meta.shipsite_ref, 16);
  const test = modeOf(env) === "test";
  const completed = {
    plan: saved.tier,
    amount_usd: Number(saved.amount_usd),
    ...(test ? { test: true } : {}),
  };
  const granted = {
    tier: saved.tier,
    amount_usd: Number(saved.amount_usd),
    provider: PROVIDER,
    order_id: orderIdValue,
    ...(offer ? { offer_id: offer } : {}),
    ...(variant ? { variant } : {}),
    ...(moment ? { moment } : {}),
    ...(attr && /^[0-9a-f]{16}$/.test(attr) ? { ref: attr } : {}),
    ...(test ? { test: true } : {}),
  };
  const id = kind === "purchase"
    ? await recordServerEvent(env, "checkout_completed", completed)
    : await recordServerEvent(env, "refund", granted);
  if (kind === "purchase") await recordServerEvent(env, "purchase", granted);
  await env.DB.prepare("INSERT INTO shipsite_pay_events (dedupe, event_id, created_at) VALUES (?, ?, ?)")
    .bind(dedupe, id || "", new Date().toISOString())
    .run();
  return json({ ok: true });
}

void productOf;
