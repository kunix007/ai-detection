"use client";

// One helper for the site's event record (owner-accounts.md, Events).
// Each call does the three required things: window.__shipsiteEvents, the
// production analytics platforms, and POST /api/_site/events.

export type EventProps = Record<string, string | number | boolean>;

type Report = (name: string, props?: EventProps) => void;

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

declare global {
  interface Window {
    __shipsiteEvents?: { name: string; path: string; props?: EventProps; at: string }[];
    __shipsiteFunnel?: unknown;
    gtag?: (...args: unknown[]) => void;
    plausible?: (name: string, options?: { props?: EventProps }) => void;
    clarity?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

function shortProps(props: EventProps | undefined): EventProps {
  const out: EventProps = {};
  if (!props) return out;
  for (const [key, value] of Object.entries(props).slice(0, 12)) {
    if (!/^[a-z][a-z0-9_]{0,31}$/.test(key)) continue;
    if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    else if (typeof value === "boolean") out[key] = value;
    else if (typeof value === "string") out[key] = value.slice(0, 120);
  }
  return out;
}

function productionHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host !== "localhost" && !host.endsWith(".workers.dev");
}

/** The selling-funnel contract (owner-accounts.md). Copied exactly, unchanged. */
export function installShipsiteFunnel(track: Report): unknown {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__shipsiteFunnel) return window.__shipsiteFunnel;
  var MOMENTS = ["wait","limit","result","export","return","page"];
  var TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  var VARIANT = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
  var ref = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  var state = { version: "selling-funnel.v1", ref: ref, events: [] as { name: string; props: EventProps; at: string }[] };
  window.__shipsiteFunnel = state;
  function own(el: Element) {
    var out: EventProps = {};
    var moment = el.getAttribute("data-shipsite-moment");
    if (moment && MOMENTS.indexOf(moment) >= 0) out.moment = moment;
    var offer = el.getAttribute("data-shipsite-offer");
    if (offer && TAG.test(offer)) out.offer_id = offer;
    var variant = el.getAttribute("data-shipsite-variant");
    if (variant && variant.length <= 80 && VARIANT.test(variant)) out.variant = variant;
    return out;
  }
  function tagsOf(el: Element) {
    var out = own(el);
    var wall = el.closest("[data-shipsite-paywall]");
    if (wall && wall !== el) { var w = own(wall); for (var key in w) if (!(key in out)) out[key] = w[key]; }
    return out;
  }
  function report(name: string, props: EventProps) {
    var body = Object.assign({}, props, { ref: ref });
    state.events.push({ name: name, props: body, at: new Date().toISOString() });
    try { track(name, body); } catch (e) { /* a failed report never blocks the page */ }
  }
  function decorate(a: HTMLAnchorElement | null) {
    if (!a || !a.getAttribute || !a.getAttribute("href")) return;
    try {
      var url = new URL(a.getAttribute("href") || "", location.href);
      if (url.origin !== location.origin) return;
      var t = tagsOf(a);
      url.searchParams.set("sfr", ref);
      if (t.offer_id) url.searchParams.set("offer", String(t.offer_id));
      if (t.variant) url.searchParams.set("variant", String(t.variant));
      if (t.moment) url.searchParams.set("moment", String(t.moment));
      var next = url.pathname + url.search + url.hash;
      if (a.getAttribute("href") !== next) a.setAttribute("href", next);
    } catch (e) { /* a malformed href is left as written */ }
  }
  function shown(el: Element) {
    if (el.closest("[hidden]") || el.closest("[aria-hidden=true]")) return false;
    var r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    var s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity || 1) > 0;
  }
  var showing = new WeakSet();
  function scan() {
    document.querySelectorAll("[data-shipsite-paywall]").forEach(function (el) {
      var now = shown(el);
      if (now && !showing.has(el)) { showing.add(el); report("paywall_shown", tagsOf(el)); }
      else if (!now && showing.has(el)) showing.delete(el);
    });
    document.querySelectorAll("a[data-shipsite-cta]").forEach(function (node) { decorate(node as HTMLAnchorElement); });
  }
  document.addEventListener("click", function (event) {
    var target = event.target as Element | null;
    var el = target && target.closest ? target.closest("[data-shipsite-cta]") : null;
    if (!el) return;
    var a = el.closest("a[href]") as HTMLAnchorElement | null;
    if (a) decorate(a);
    report("cta_click", tagsOf(el));
  }, true);
  var pending = false;
  function later() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; scan(); });
  }
  new MutationObserver(later).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "style", "open", "data-state", "aria-hidden"] });
  // A card that fades or grows in becomes visible after its last mutation: read it again when the motion ends.
  document.addEventListener("transitionend", later, true);
  document.addEventListener("animationend", later, true);
  window.addEventListener("load", later);
  scan();
  return state;
}

/** Report one named event the moment it happens. Never call this on page load
 *  except for page_view, which is the page-view event itself. */
export function recordEvent(name: string, props?: EventProps): void {
  if (typeof window === "undefined" || !NAME_RE.test(name)) return;
  const path = window.location.pathname || "/";
  const at = new Date().toISOString();
  const bodyProps = shortProps(props);
  const entry = { name, path, props: bodyProps, at };
  const list = (window.__shipsiteEvents ??= []);
  list.push(entry);
  if (productionHost()) {
    try { window.gtag?.("event", name, bodyProps); } catch { /* a missing tag never blocks the record */ }
    try { window.plausible?.(name, { props: bodyProps }); } catch { /* same */ }
    try {
      window.clarity?.("event", name);
      window.clarity?.("set", "funnel_step", name);
    } catch { /* same */ }
    try {
      window.dataLayer?.push({ event: name, ...bodyProps });
    } catch { /* same */ }
  }
  const body = JSON.stringify({ name, path, props: bodyProps, occurred_at: at });
  try {
    if (navigator.sendBeacon) {
      const sent = navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      if (sent) return;
    }
  } catch { /* fall through to fetch */ }
  try {
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).then((response) => { void response.body?.cancel(); }).catch(() => undefined);
  } catch { /* a failed record never blocks the visitor */ }
}
