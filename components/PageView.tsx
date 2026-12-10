"use client";

import { useEffect, useRef } from "react";
import { installShipsiteFunnel, recordEvent, type EventProps } from "@/lib/events";

/** A page view, recorded when this page mounts, not on document load.
 *  entrance is true when the referrer is empty or another host and this
 *  navigation is not a reload. The entrance also carries the other host and
 *  utm_source when each is present (owner-accounts.md, Events). This site
 *  measures in aggregate, so nothing is kept in the browser for it. */
function pageViewProps(): EventProps {
  if (typeof document === "undefined") return {};
  let referrerHost = "";
  try {
    referrerHost = document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    referrerHost = "";
  }
  const fromOutside = referrerHost === "" || referrerHost !== window.location.hostname;
  let reload = false;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    reload = nav?.type === "reload";
  } catch {
    reload = false;
  }
  if (!fromOutside || reload) return {};
  const props: EventProps = { entrance: true };
  if (referrerHost && referrerHost !== window.location.hostname) props.referrer = referrerHost;
  try {
    const source = new URL(window.location.href).searchParams.get("utm_source");
    if (source) props.utm_source = source.slice(0, 120);
  } catch { /* a malformed address still counts as an entrance */ }
  return props;
}

export function PageView({ path }: { path: string }) {
  const reported = useRef("");
  useEffect(() => {
    installShipsiteFunnel(recordEvent);
    if (reported.current === path) return;
    reported.current = path;
    recordEvent("page_view", pageViewProps());
  }, [path]);
  return null;
}
