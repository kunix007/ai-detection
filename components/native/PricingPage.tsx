"use client";

import { useState } from "react";
import type { PageContent, PageSection } from "../../lib/content";
import { normalizeRoutePath, type SiteConfig } from "../../lib/site-config";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageFaq, SectionContent } from "./PageSections";
import { RichText } from "./RichText";

/**
 * The pricing page: Free, Pro, Teams — monthly and yearly sheets behind one
 * toggle, on the contract's own numbers ($9.95/$99 and $19.95/$199 at the 17%
 * annual rate; the yearly sheet strikes the twelve-month monthly total, the
 * only strike the contract allows). Sales are open (lib/site-config.json,
 * publicSalesAllowed), so every paid sheet's call to action is its own
 * checkout link for that tier: monthly and annual alike.
 */

type PlanCopy = { title: string; body: string };

type PageCta = { id?: string; action?: string; product?: string; label?: string };

/** The contract's tier ids (backend/plans.mjs): checkout charges these. */
const TIER: Record<string, string> = {
  pro: "pro",
  teams: "teams",
  "pro-yearly": "pro-annual",
  "teams-yearly": "teams-annual",
};

/**
 * Split a plan's approved body copy into scannable fragments without changing
 * a word: at sentence ends, then at "; " and ": ", and at a comma when the
 * next fragment starts a number (so "50 PDF report exports a month, batch up
 * to 10 documents" reads as one fact per line). Long plan paragraphs otherwise
 * stack into a wall of 30-word items.
 */
function planFacts(body: string): string[] {
  const sentences = body.split(/(?<=[.!?])\s+/);
  const facts: string[] = [];
  for (const sentence of sentences) {
    const parts = sentence.split(/(?<=[;:])\s+|,\s+(?=(?:up to )?\d)/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.length > 0) facts.push(trimmed);
    }
  }
  return facts;
}

function planCopyById(content: PageContent): Record<string, PlanCopy> {
  const plans = content.sections.find((section) => section.id === "plans");
  const items = plans?.items ?? [];
  const byTitle: Record<string, PlanCopy> = {};
  for (const item of items) {
    if (item.title.startsWith("Pro —")) byTitle.pro = { title: item.title, body: item.body };
    else if (item.title.startsWith("Teams —")) byTitle.teams = { title: item.title, body: item.body };
  }
  return byTitle;
}

function CheckoutLink({ tier, label, featured }: { tier: string; label: string; featured?: boolean }) {
  return (
    <a
      className={featured ? "plan-cta plan-cta--featured" : "plan-cta"}
      href={`/api/pay/checkout?plan=${tier}`}
      rel="nofollow"
      data-shipsite-checkout=""
      data-product={tier}
      data-shipsite-cta=""
      data-shipsite-moment="page"
      data-shipsite-offer={tier}
    >
      {label}
    </a>
  );
}

function Card({
  name,
  price,
  note,
  strike,
  featured,
  offerId,
  footer,
}: {
  name: string;
  price: string;
  note?: string;
  strike?: string;
  featured?: boolean;
  offerId?: string;
  footer: React.ReactNode;
}) {
  const offer = offerId
    ? {
        "data-shipsite-paywall": "",
        "data-shipsite-moment": "page",
        "data-shipsite-reason": "feature",
        "data-shipsite-offer": offerId,
      }
    : {};
  return (
    <article className={featured ? "plan plan--featured" : "plan"} {...offer}>
      <h2 className="plan-name">{name}</h2>
      <p className="plan-price">
        <span className="plan-amount">{price}</span>
        {strike ? <s className="plan-strike">{strike}</s> : null}
        {note ? <span className="plan-price-note">{note}</span> : null}
      </p>
      {footer}
    </article>
  );
}

export function PricingPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const [billing, setBilling] = useState<"month" | "year">("month");
  const t = uiStringsFor(config.language);
  const lastModified = config.routes.find((route) => normalizeRoutePath(route.path) === "/pricing")?.lastModified;
  const copy = planCopyById(content);
  const detailCopy = [copy.pro, copy.teams];
  const ctas = (content as { ctas?: PageCta[] }).ctas ?? [];
  const ctaLabel = (id: string, fallback: string) =>
    ctas.find((c) => c.id === id)?.label ?? fallback;
  const comparison = content.sections.find((section) => section.id === "compare");
  const rest = content.sections.filter((section) => section.id !== "plans" && section.id !== "compare");
  // A table whose rows carry a leading row label (one more cell than columns)
  // gets an empty corner header and row headers, so values line up under the columns.
  const table = comparison?.table;
  const rowLabel =
    !!table && table.rows.length > 0 && table.rows.every((row) => row.cells.length === table.columns.length + 1);

  return (
    <>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="main" className="page-main pricing-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="lede" text={content.heroText} /> : null}
        </header>

        <section className="plans" aria-label="The plans" id="plans">
          <div className="billing-toggle" role="group" aria-label="Billing period">
            <button
              type="button"
              className={billing === "month" ? "toggle-option toggle-option--on" : "toggle-option"}
              aria-pressed={billing === "month"}
              onClick={() => setBilling("month")}
            >
              Monthly
            </button>
            <button
              type="button"
              className={billing === "year" ? "toggle-option toggle-option--on" : "toggle-option"}
              aria-pressed={billing === "year"}
              onClick={() => setBilling("year")}
            >
              Yearly (save 17%)
            </button>
          </div>

          <div className="plan-grid">
            <Card
              name="Free"
              price="$0"
              footer={
                <a className="plan-link" href="/free-ai-detector/">
                  Check a draft free
                </a>
              }
            />
            {billing === "month" ? (
              <Card
                name="Pro"
                price="$9.95/mo"
                note="Recommended"
                featured
                offerId="pro"
                footer={
                  <CheckoutLink
                    tier={TIER.pro}
                    label={ctaLabel("get-pro", "Get Pro — $9.95/mo")}
                    featured
                  />
                }
              />
            ) : (
              <Card
                name="Pro yearly"
                price="$8.25/mo"
                strike="$119.40"
                note="billed $99 once a year"
                featured
                offerId="pro-annual"
                footer={
                  <CheckoutLink
                    tier={TIER["pro-yearly"]}
                    label={ctaLabel("get-pro-yearly", "Get Pro — yearly")}
                    featured
                  />
                }
              />
            )}
            {billing === "month" ? (
              <Card
                name="Teams"
                price="$19.95/mo"
                offerId="teams"
                footer={
                  <CheckoutLink tier={TIER.teams} label={ctaLabel("get-teams", "Get Teams — $19.95/mo")} />
                }
              />
            ) : (
              <Card
                name="Teams yearly"
                price="$16.58/mo"
                strike="$239.40"
                note="billed $199 once a year"
                offerId="teams-annual"
                footer={
                  <CheckoutLink
                    tier={TIER["teams-yearly"]}
                    label={ctaLabel("get-teams-yearly", "Get Teams — yearly")}
                  />
                }
              />
            )}
          </div>

          <ul className="plan-details" aria-label="What each plan includes">
            {detailCopy.map((c) => (
              <li className="plan-detail" key={c.title}>
                <h3 className="plan-says">{c.title}</h3>
                <ul className="plan-facts">
                  {planFacts(c.body).map((fact, index) => (
                    <li key={index}>
                      <RichText as="span" text={fact} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="copy-band" aria-label={content.h1}>
          <div className="page-inner">
            <div className="copy-stack">
              {comparison ? (
                <section className="copy-section" id={comparison.id}>
                  <h2>{comparison.title}</h2>
                  <div className="section-body">
                    {comparison.body ? <RichText text={comparison.body} /> : null}
                    {comparison.table ? (
                      <div className="table-scroll">
                        <table>
                          {comparison.table.caption ? <caption>{comparison.table.caption}</caption> : null}
                          <thead>
                            <tr>
                              {rowLabel ? (
                                <th scope="col">
                                  <span className="visually-hidden">Feature</span>
                                </th>
                              ) : null}
                              {comparison.table.columns.map((column) => (
                                <th key={column} scope="col">
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {comparison.table.rows.map((row) => (
                              <tr key={row.cells.join("|")}>
                                {row.cells.map((cell, index) =>
                                  rowLabel && index === 0 ? (
                                    <th key={cell} scope="row">
                                      {cell}
                                    </th>
                                  ) : (
                                    <td key={`${index}-${cell}`}>
                                      <RichText as="span" text={cell} />
                                    </td>
                                  ),
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                </section>
              ) : null}
              {rest.map((section: PageSection) => (
                <section key={section.id} className="copy-section" id={section.id}>
                  <h2>{section.title}</h2>
                  <SectionContent section={section} />
                </section>
              ))}
              <PageFaq content={content} />
            </div>
          </div>
        </section>
        {lastModified ? (
          <p className="ss-hint" style={{ marginTop: 18 }}>
            <time dateTime={lastModified}>
              {formatMessage(t.lastUpdated, { date: formatLastUpdated(lastModified, config.language) })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
