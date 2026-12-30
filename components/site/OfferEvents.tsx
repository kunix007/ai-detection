"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "../../lib/shipsite-events";

const MOMENTS = new Set(["limit", "export", "page", "result"]);
const REASONS = new Set(["once", "price", "quality", "feature", "privacy"]);
const TOKEN = /^[\w.-]{1,40}$/;

type WallToken = { readonly token: string };
type FunnelState = {
  wallToken?: (props: Record<string, string>) => WallToken | null;
  ownWalls?: { add: (wall: WallToken) => void };
  noteOwn?: (wall: WallToken) => void;
};

function funnel(): FunnelState | undefined {
  if (typeof window === "undefined") return;
  return (window as Window & { __shipsiteFunnel?: FunnelState }).__shipsiteFunnel;
}

/**
 * The platform funnel posts paywall_shown without reason. The Events contract
 * requires moment, reason and offer_id. Post that body once, then mark the
 * funnel's wall token so its deferred impression is dropped.
 */
export function OfferEvents() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    const seen = new WeakMap<Element, string>();

    function shown(el: Element): boolean {
      if (el.closest("[hidden], [aria-hidden=true]")) return false;
      const box = el.getBoundingClientRect();
      if (!(box.width > 0 && box.height > 0)) return false;
      if (
        document.visibilityState === "hidden" ||
        box.bottom <= 0 ||
        box.right <= 0 ||
        box.top >= window.innerHeight ||
        box.left >= window.innerWidth
      ) return false;
      const style = getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity || 1) > 0;
    }

    function claim(props: { moment: string; offer_id: string }) {
      const state = funnel();
      const wall = state?.wallToken?.(props);
      if (!wall) return;
      state?.ownWalls?.add(wall);
      state?.noteOwn?.(wall);
    }

    function scan() {
      document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => {
        if (!shown(el)) return;
        const moment = el.getAttribute("data-shipsite-moment") || "";
        const reason = el.getAttribute("data-shipsite-reason") || "";
        const offer = el.getAttribute("data-shipsite-offer") || "";
        if (!MOMENTS.has(moment) || !REASONS.has(reason) || !TOKEN.test(offer)) return;
        const key = `${pathname}|${moment}|${reason}|${offer}`;
        if (seen.get(el) === key) return;
        seen.set(el, key);
        claim({ moment, offer_id: offer });
        track("paywall_shown", { moment, reason, offer_id: offer });
      });
    }

    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const press = target?.closest("[data-shipsite-cta]");
      if (!press || press.closest("[disabled], [aria-disabled=true]")) return;
      const moment = press.getAttribute("data-shipsite-moment") || "";
      const offer = press.getAttribute("data-shipsite-offer") || "";
      const reason = press.getAttribute("data-shipsite-reason") || "";
      if (!MOMENTS.has(moment) || !TOKEN.test(offer)) return;
      track("cta_click", {
        moment,
        offer_id: offer,
        ...(REASONS.has(reason) ? { reason } : {}),
      });
    }

    scan();
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(scan) : null;
    document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => observer?.observe(el));
    window.addEventListener("scroll", scan, { passive: true });
    window.addEventListener("resize", scan);
    document.addEventListener("click", onClick, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", scan);
      window.removeEventListener("resize", scan);
      document.removeEventListener("click", onClick, true);
    };
  }, [pathname]);

  return null;
}
