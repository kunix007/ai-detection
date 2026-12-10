import { siteConfig } from "./site-config";

/** The measurement tags the owner set in lib/site-config.json (owner-accounts.md,
 *  Measurement). Read here so a build that drops the field is caught. The
 *  snippets are the owner's, passed through exactly, never rewritten. */

type AnalyticsTags = {
  ga4?: string;
  plausible?: string;
  clarity?: string;
  custom?: readonly string[];
};

function asTags(value: unknown): AnalyticsTags {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const record = value as Record<string, unknown>;
  const text = (key: string) => (typeof record[key] === "string" ? (record[key] as string) : "");
  const custom = Array.isArray(record.custom)
    ? record.custom.filter((tag): tag is string => typeof tag === "string")
    : [];
  return { ga4: text("ga4"), plausible: text("plausible"), clarity: text("clarity"), custom };
}

export const analyticsTags: AnalyticsTags = asTags(
  (siteConfig as { analyticsTags?: unknown }).analyticsTags,
);

/** True when the owner set any measurement tag. The tags themselves are the
 *  owner's snippets and are never rewritten or injected by this site. */
export function hasAnalyticsTags(tags: AnalyticsTags = analyticsTags): boolean {
  return Boolean(tags.ga4 || tags.plausible || tags.clarity || (tags.custom && tags.custom.length > 0));
}
