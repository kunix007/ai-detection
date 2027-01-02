// Direct Google sign-in with the site's own OAuth client (GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET), used whenever that pair is set, so the site signs its
// visitors in without the Shipsite broker. When the pair is absent this module
// answers nothing (null) and worker.mjs falls back to the platform's
// handleShipsiteAuth broker path, so sign-in keeps working either way.
//
// This module touches no payment: it only reads the site's own entitlement
// table (read-only) to fill the plan name in /api/auth/me, exactly as the
// platform's handleShipsiteAuth does. Checkout, products, webhooks and grants
// stay in the payments module.
//
// Accounts and sessions live in the site's D1 exactly as the broker path
// keeps them: the same shipsite_auth_attempts / shipsite_auth_identities /
// shipsite_sessions tables, the same shipsite_session + shipsite_session_hint
// cookies, the same /api/auth/me answer shape the header's AccountArea reads.
//
// Flow: authorization-code with scope "openid email profile", a random state
// and nonce bound server-side (state hash + nonce hash in D1, the pair itself
// only in a short-lived HttpOnly cookie), and the returned id_token checked
// (issuer, audience, expiry, nonce, verified email) and cross-checked against
// Google's userinfo endpoint with the bearer token before a session row is
// written. The token response comes straight from Google's token endpoint over
// TLS, so per OIDC Core §3.1.3.7 that direct fetch replaces a JWKS signature
// check.

const SESSION_COOKIE = "shipsite_session";
const HINT_COOKIE = "shipsite_session_hint";
const ATTEMPT_COOKIE = "google_oauth_state";
const ATTEMPT_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_SEC = 30 * 24 * 60 * 60;
const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

const readyDb = new WeakMap();

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Pragma: "no-cache" },
  });
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomToken(bytes = 32) {
  const raw = new Uint8Array(bytes);
  crypto.getRandomValues(raw);
  return btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomHex(bytes = 32) {
  const raw = new Uint8Array(bytes);
  crypto.getRandomValues(raw);
  return Array.from(raw).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readCookieValues(request, name) {
  const raw = request.headers.get("cookie") || "";
  const values = [];
  for (const piece of raw.split(";")) {
    const eq = piece.indexOf("=");
    if (eq < 0) continue;
    if (piece.slice(0, eq).trim() !== name) continue;
    let value = piece.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) value = value.slice(1, -1);
    values.push(decodeURIComponent(value));
  }
  return values;
}

function secureCookies(request) {
  try { return new URL(request.url).protocol === "https:"; } catch { return true; }
}

function sessionCookieHeaders(request, token) {
  const base = `Path=/; ${secureCookies(request) ? "Secure;" : ""} SameSite=Lax`;
  return [
    `${SESSION_COOKIE}=${token}; ${base}; HttpOnly; Max-Age=${SESSION_TTL_SEC}`,
    `${HINT_COOKIE}=1; ${base}; Max-Age=${SESSION_TTL_SEC}`,
  ];
}

function clearedSessionCookieHeaders(request) {
  const base = `Path=/; ${secureCookies(request) ? "Secure;" : ""} SameSite=Lax`;
  return [`${SESSION_COOKIE}=; ${base}; HttpOnly; Max-Age=0`, `${HINT_COOKIE}=; ${base}; Max-Age=0`];
}

function attemptCookieHeader(request, state, nonce) {
  const secure = secureCookies(request) ? "Secure;" : "";
  return `${ATTEMPT_COOKIE}=${encodeURIComponent(`${state}.${nonce}`)}; Path=/api/auth; HttpOnly; ${secure} SameSite=Lax; Max-Age=${Math.floor(ATTEMPT_TTL_MS / 1000)}`;
}

function clearedAttemptCookieHeader(request) {
  const secure = secureCookies(request) ? "Secure;" : "";
  return `${ATTEMPT_COOKIE}=; Path=/api/auth; HttpOnly; ${secure} SameSite=Lax; Max-Age=0`;
}

async function ensureTables(db) {
  if (!db) throw new Error("auth_db_missing");
  let pending = readyDb.get(db);
  if (!pending) {
    pending = (async () => {
      // Same tables the broker path uses, so the two paths share one account
      // and session store whichever one is live.
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_auth_attempts (
        state_hash TEXT PRIMARY KEY,
        proof_hash TEXT NOT NULL,
        return_to TEXT NOT NULL,
        expires_at_ms INTEGER NOT NULL,
        used_at_ms INTEGER
      )`).run();
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_auth_identities (
        sub TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        user_sub TEXT NOT NULL,
        name TEXT,
        picture TEXT,
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      )`).run();
      await db.prepare("CREATE INDEX IF NOT EXISTS idx_shipsites_auth_identities_email ON shipsite_auth_identities(email)").run();
      await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_sessions (
        id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL,
        user_sub TEXT NOT NULL,
        user_email TEXT,
        expires_at TEXT NOT NULL
      )`).run();
    })().catch((error) => { readyDb.delete(db); throw error; });
    readyDb.set(db, pending);
  }
  return pending;
}

/** A same-origin path only ("/", "/pricing/", ...); anything else becomes "/". */
function safeSiteDestination(raw, origin) {
  if (typeof raw !== "string" || !raw) return "/";
  let candidate = raw;
  try {
    if (/^https?:\/\//i.test(candidate)) {
      const parsed = new URL(candidate);
      if (parsed.origin !== origin) return "/";
      candidate = parsed.pathname + parsed.search + parsed.hash;
    }
    const resolved = new URL(candidate, origin);
    if (resolved.origin !== origin) return "/";
    if (resolved.pathname.startsWith("/api/") || resolved.pathname.startsWith("/admin")) return "/";
    return resolved.pathname + resolved.search + resolved.hash || "/";
  } catch {
    return "/";
  }
}

function googleDirectConfigured(env) {
  return Boolean(
    typeof env.GOOGLE_CLIENT_ID === "string" && env.GOOGLE_CLIENT_ID.trim()
    && typeof env.GOOGLE_CLIENT_SECRET === "string" && env.GOOGLE_CLIENT_SECRET.trim()
    && env.DB,
  );
}

function base64UrlDecodeJson(segment) {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

/**
 * Checks a Google id_token and cross-checks it against Google's userinfo
 * endpoint with the bearer token from the same token response. The token
 * response arrives directly from Google's token endpoint over TLS, so per
 * OIDC Core §3.1.3.7 that direct fetch replaces a JWKS signature check; the
 * issuer, audience, expiry, nonce and verified email are still all checked.
 */
async function verifyIdToken(idToken, accessToken, clientId, expectedNonce) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw new Error("id_token_malformed");
  const claims = base64UrlDecodeJson(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp < now - 60) throw new Error("id_token_expired");
  const issuers = ["accounts.google.com", "https://accounts.google.com"];
  if (!issuers.includes(claims.iss)) throw new Error("id_token_issuer_unknown");
  if (claims.aud !== clientId) throw new Error("id_token_audience_mismatch");
  if (!expectedNonce || claims.nonce !== expectedNonce) throw new Error("id_token_nonce_mismatch");
  if (typeof claims.email !== "string" || !claims.email.includes("@") || claims.email_verified !== true) {
    throw new Error("id_token_email_unverified");
  }
  if (typeof accessToken !== "string" || !accessToken) throw new Error("id_token_no_access_token");
  const profileResponse = await fetch(USERINFO_URL, {
    headers: { accept: "application/json", authorization: `Bearer ${accessToken}` },
  });
  if (!profileResponse.ok) throw new Error(`userinfo_status_${profileResponse.status}`);
  const profile = await profileResponse.json();
  if (!profile || typeof profile.sub !== "string" || profile.sub !== String(claims.sub)) {
    throw new Error("userinfo_subject_mismatch");
  }
  if (typeof profile.email !== "string" || !profile.email.includes("@") || profile.email_verified !== true) {
    throw new Error("userinfo_email_unverified");
  }
  if (profile.email !== claims.email) throw new Error("userinfo_email_mismatch");
  const name = typeof profile.name === "string" && profile.name.trim() ? profile.name.trim() : null;
  const picture = typeof profile.picture === "string" && /^https:\/\//.test(profile.picture) ? profile.picture : null;
  return {
    sub: profile.sub,
    email: profile.email,
    name,
    picture,
  };
}

/** One stable user_sub per person across identity re-signins (Google sub first, then email). */
async function stableUserSub(db, identity) {
  const now = Date.now();
  const bySub = await db.prepare("SELECT user_sub FROM shipsite_auth_identities WHERE sub=?").bind(identity.sub).first();
  if (bySub?.user_sub) {
    await db.prepare("UPDATE shipsite_auth_identities SET name=?,picture=?,email=?,updated_at_ms=? WHERE sub=?")
      .bind(identity.name, identity.picture, identity.email, now, identity.sub).run();
    return bySub.user_sub;
  }
  const byEmail = await db.prepare("SELECT user_sub FROM shipsite_auth_identities WHERE LOWER(email)=LOWER(?) ORDER BY updated_at_ms DESC LIMIT 1")
    .bind(identity.email).first();
  if (byEmail?.user_sub) {
    await db.prepare("UPDATE shipsite_auth_identities SET sub=?,name=?,picture=?,updated_at_ms=? WHERE user_sub=?")
      .bind(identity.sub, identity.name, identity.picture, now, byEmail.user_sub).run();
    return byEmail.user_sub;
  }
  const userSub = identity.sub.slice(0, 255);
  await db.prepare("INSERT INTO shipsite_auth_identities (sub,email,user_sub,name,picture,created_at_ms,updated_at_ms) VALUES (?,?,?,?,?,?,?)")
    .bind(identity.sub, identity.email, userSub, identity.name, identity.picture, now, now).run();
  return userSub;
}

async function handleConfig(request, env) {
  return json({ sign_in_ready: googleDirectConfigured(env), google_direct: true }, 200);
}

async function handleStart(request, env, url) {
  const origin = url.origin;
  const destination = safeSiteDestination(url.searchParams.get("returnTo") ?? url.searchParams.get("return_to") ?? url.searchParams.get("return"), origin);
  await ensureTables(env.DB);
  const now = Date.now();
  const state = randomHex(32);
  const nonce = randomToken(24);
  await env.DB.prepare("INSERT INTO shipsite_auth_attempts (state_hash,proof_hash,return_to,expires_at_ms) VALUES (?,?,?,?)")
    .bind(await sha256Hex(state), await sha256Hex(nonce), destination, now + ATTEMPT_TTL_MS).run();
  if (Math.random() < 0.1) {
    await env.DB.prepare("DELETE FROM shipsite_auth_attempts WHERE expires_at_ms<?").bind(now).run().catch(() => {});
  }
  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set("client_id", env.GOOGLE_CLIENT_ID.trim());
  authorize.searchParams.set("redirect_uri", origin + "/api/auth/google/callback");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("nonce", nonce);
  return new Response(null, {
    status: 302,
    headers: { Location: authorize.toString(), "Cache-Control": "no-store", Pragma: "no-cache", "Set-Cookie": attemptCookieHeader(request, state, nonce) },
  });
}

function errorRedirect(request, destination, code) {
  const target = new URL(destination, new URL(request.url).origin);
  target.searchParams.set("sign_in_error", code);
  const headers = new Headers({ Location: target.toString(), "Cache-Control": "no-store", Pragma: "no-cache" });
  headers.append("Set-Cookie", clearedAttemptCookieHeader(request));
  return new Response(null, { status: 302, headers });
}

async function handleCallback(request, env, url) {
  const origin = url.origin;
  const clientId = env.GOOGLE_CLIENT_ID.trim();
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code") || "";
  const googleError = url.searchParams.get("error");
  const cookieValue = readCookieValues(request, ATTEMPT_COOKIE)[0] || "";
  const dot = cookieValue.indexOf(".");
  const cookieState = dot > 0 ? cookieValue.slice(0, dot) : "";
  const cookieNonce = dot > 0 ? cookieValue.slice(dot + 1) : "";
  const fallbackDestination = safeSiteDestination(null, origin);

  if (googleError) return errorRedirect(request, fallbackDestination, "google_login_cancelled");
  if (!/^[0-9a-f]{16,128}$/.test(state) || !cookieState || cookieState !== state || !/^[A-Za-z0-9_-]{16,128}$/.test(cookieNonce)) {
    return errorRedirect(request, fallbackDestination, "google_login_state_mismatch");
  }

  await ensureTables(env.DB);
  const stateHash = await sha256Hex(state);
  const nonceHash = await sha256Hex(cookieNonce);
  const row = await env.DB.prepare("SELECT return_to,expires_at_ms,used_at_ms FROM shipsite_auth_attempts WHERE state_hash=?").bind(stateHash).first();
  if (!row || row.used_at_ms || Number(row.expires_at_ms) <= Date.now() || row.proof_hash !== nonceHash) {
    return errorRedirect(request, fallbackDestination, "google_login_state_mismatch");
  }
  const destination = safeSiteDestination(row.return_to, origin);
  const consumed = await env.DB.prepare("UPDATE shipsite_auth_attempts SET used_at_ms=? WHERE state_hash=? AND used_at_ms IS NULL AND expires_at_ms>?")
    .bind(Date.now(), stateHash, Date.now()).run();
  if (!consumed.meta || consumed.meta.changes !== 1) {
    return errorRedirect(request, destination, "google_login_state_mismatch");
  }
  if (!code) return errorRedirect(request, destination, "google_login_cancelled");

  let tokenBody;
  try {
    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: env.GOOGLE_CLIENT_SECRET.trim(),
        redirect_uri: origin + "/api/auth/google/callback",
        grant_type: "authorization_code",
      }).toString(),
    });
    if (!tokenResponse.ok) return errorRedirect(request, destination, "google_login_token_exchange_failed");
    tokenBody = await tokenResponse.json();
  } catch {
    return errorRedirect(request, destination, "google_login_token_exchange_failed");
  }
  if (!tokenBody || typeof tokenBody.id_token !== "string") {
    return errorRedirect(request, destination, "google_login_token_exchange_failed");
  }

  let identity;
  try {
    identity = await verifyIdToken(tokenBody.id_token, tokenBody.access_token, clientId, cookieNonce);
  } catch {
    return errorRedirect(request, destination, "google_login_verification_failed");
  }

  const userSub = await stableUserSub(env.DB, identity);
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();
  await env.DB.prepare("INSERT INTO shipsite_sessions (id,token_hash,user_sub,user_email,expires_at) VALUES (?,?,?,?,?)")
    .bind(id, tokenHash, userSub, identity.email, expiresAt).run();

  const headers = new Headers({ Location: destination, "Cache-Control": "no-store", Pragma: "no-cache" });
  for (const cookie of sessionCookieHeaders(request, token)) headers.append("Set-Cookie", cookie);
  headers.append("Set-Cookie", clearedAttemptCookieHeader(request));
  return new Response(null, { status: 302, headers });
}

async function handleMe(request, env) {
  const token = readCookieValues(request, SESSION_COOKIE)[0] || "";
  if (!token || !/^[A-Za-z0-9_-]{16,128}$/.test(token) || !env.DB) return json({ signedIn: false }, 401);
  try {
    const tokenHash = await sha256Hex(token);
    const row = await env.DB.prepare("SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash=? LIMIT 1").bind(tokenHash).first();
    if (!row) return json({ signedIn: false }, 401);
    const rawExp = row.expires_at;
    let expMs = typeof rawExp === "number" ? rawExp : Date.parse(String(rawExp || ""));
    if (typeof rawExp === "number" && expMs < 1e12) expMs *= 1000;
    if (!Number.isFinite(expMs) || expMs <= Date.now()) return json({ signedIn: false }, 401);
    let name = null, picture = null;
    try {
      const identity = await env.DB.prepare("SELECT name, picture FROM shipsite_auth_identities WHERE user_sub=? LIMIT 1").bind(row.user_sub).first();
      if (identity) { name = identity.name || null; picture = identity.picture || null; }
    } catch { /* identity table optional */ }
    let plan = "free", subscription = false;
    try {
      let ent = await env.DB.prepare("SELECT tier FROM shipsite_plans WHERE client_ref=? AND status='active' ORDER BY current_period_end DESC LIMIT 1").bind(row.id).first();
      if (!ent && row.user_sub) {
        // A grant outlives its session: find the buyer's active plan by identity too.
        ent = await env.DB.prepare("SELECT tier FROM shipsite_plans WHERE user_sub=? AND status='active' ORDER BY current_period_end DESC LIMIT 1").bind(row.user_sub).first();
      }
      if (ent && ent.tier) { plan = String(ent.tier); subscription = true; }
    } catch { /* plan table optional */ }
    return json({ signedIn: true, user: { email: row.user_email, name, picture }, plan, subscription }, 200);
  } catch {
    return json({ signedIn: false }, 401);
  }
}

async function handleLogout(request, env) {
  const token = readCookieValues(request, SESSION_COOKIE)[0] || "";
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Pragma: "no-cache" });
  for (const cookie of clearedSessionCookieHeaders(request)) headers.append("Set-Cookie", cookie);
  if (token && /^[A-Za-z0-9_-]{16,128}$/.test(token) && env.DB) {
    try {
      const tokenHash = await sha256Hex(token);
      await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash=?").bind(tokenHash).run();
    } catch { /* the cookies are cleared either way */ }
  }
  return new Response(JSON.stringify({ signedIn: false, signedOut: true }), { status: 200, headers });
}

/** The direct-Google /api/auth/* router. Answers null when the site's own client is not set (the broker path takes over). */
export async function handleGoogleAuth(request, env, url) {
  if (!googleDirectConfigured(env)) return null;
  if (request.method !== "GET" && !(request.method === "POST" && url.pathname === "/api/auth/logout")) return null;
  switch (url.pathname) {
    case "/api/auth/config": return handleConfig(request, env);
    case "/api/auth/google/start": return handleStart(request, env, url);
    case "/api/auth/google/callback": return handleCallback(request, env, url);
    case "/api/auth/me": return handleMe(request, env);
    case "/api/auth/logout": return handleLogout(request, env);
    default: return null;
  }
}
