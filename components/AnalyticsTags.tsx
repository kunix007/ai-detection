"use client";

import { useEffect } from "react";
import { analyticsTags } from "@/lib/analytics-tags";

/** Reads siteConfig.analyticsTags and appends the owner's tags at the end of
 *  head, in a client effect, once, and only on the production host
 *  (owner-accounts.md, Measurement). Each tag is built in code as a script
 *  element from the snippet the owner set, never injected as HTML, so a tag
 *  the owner did not set is never added. Nothing is appended when the owner
 *  set none, or on a preview, dev Worker or localhost. */

function isProductionHost(): boolean {
  const host = window.location.hostname;
  return host !== "localhost" && host !== "127.0.0.1" && !host.endsWith(".workers.dev");
}

function appendTag(head: HTMLElement, snippet: string): void {
  const source = snippet.trim();
  if (!source) return;
  const script = document.createElement("script");
  script.text = source;
  head.appendChild(script);
}

export function AnalyticsTags(): null {
  useEffect(() => {
    const head = document.head;
    if (!head || !isProductionHost() || head.querySelector("[data-shipsite-analytics]")) return;
    const snippets = [analyticsTags.ga4, analyticsTags.plausible, analyticsTags.clarity, ...(analyticsTags.custom ?? [])]
      .filter((snippet): snippet is string => Boolean(snippet && snippet.trim()));
    if (snippets.length === 0) return;
    const marker = document.createElement("meta");
    marker.setAttribute("data-shipsite-analytics", "1");
    marker.name = "shipsite-analytics";
    head.appendChild(marker);
    for (const snippet of snippets) appendTag(head, snippet);
  }, []);
  return null;
}
