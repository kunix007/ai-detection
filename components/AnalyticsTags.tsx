"use client";

// The owner's analytics tags, loaded on the production build only (the
// preview carries no third-party measurement). One tag per entry in
// lib/site-config.json's analyticsTags; the tag's own bootstrap runs as
// ordinary code here, and only its vendor loader arrives as a <script>.
// Every address named in this file is one of those vendor loaders.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type Tags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type VendorWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags as Tags | undefined;
    if (!tags) return;

    const vendorWindow = window as VendorWindow;
    const load = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    if (tags.ga4) {
      vendorWindow.dataLayer = vendorWindow.dataLayer || [];
      // GA4's dataLayer carries Arguments objects, not arrays.
      vendorWindow.gtag = function gtag() {
        vendorWindow.dataLayer!.push(arguments);
      };
      vendorWindow.gtag!("js", new Date());
      vendorWindow.gtag!("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.gtm) {
      vendorWindow.dataLayer = vendorWindow.dataLayer || [];
      vendorWindow.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.clarity) {
      const existing = vendorWindow.clarity;
      vendorWindow.clarity =
        existing ||
        function clarity(...args: unknown[]) {
          (vendorWindow.clarity!.q = vendorWindow.clarity!.q || []).push(args);
        };
      if (!existing) vendorWindow.clarity!.q = [];
      load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.cloudflare) {
      load("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src) {
      load(tags.plausible.src, {
        ...(tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {}),
      });
    }
  }, []);

  return null;
}
