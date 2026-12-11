"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { InlineText, DataTable } from "./blocks";
import { uiStringsFor } from "@/lib/ui-strings";

function priceOf(section: { items?: { title?: string; body?: string }[] }, index: number) {
  const item = section.items?.[index];
  return { title: item?.title ?? "", body: item?.body ?? "", features: item?.body?.split("\n").slice(1) ?? [] };
}

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const [annual, setAnnual] = useState(true);
  const salesPaused = !config.publicSalesAllowed;
  return <><a className="skip-link" href="#main">{s.skipToContent}</a><SiteHeader config={config} route={route} language={config.language} />
    <main id="main"><div className="ss-band pricing-page"><div className="container">
      <header className="inner-head"><h1>{content.h1}</h1><p><InlineText text={content.heroText} /></p>
        <div className="billing-toggle" role="group" aria-label={s.billingPeriod}><button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{s.monthly}</button><button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{s.annual}</button></div>
      </header>
      {salesPaused ? <p className="sales-paused" role="status">{s.salesPaused}</p> : null}
      {content.sections.map((section) => {
        if (section.id === "plans") return <section id={section.id} className="pricing-section plans-section" key={section.id}><h2 className="sr-only">{section.title}</h2><div className="pricing-tiers">{[0, 1, 2].map((tier) => {
          const plan = priceOf(section, annual ? tier + 3 : tier);
          const [price, period] = plan.title.split(" — ");
          return <article className={`price-tier${tier === 1 ? " recommended" : ""}`} key={`${annual}-${tier}`}>{tier === 1 ? <p className="tier-badge">{s.recommended}</p> : null}<h3>{plan.body.split("\n")[0]}</h3><p className="tier-price">{price}</p><p className="tier-period">{period}</p><ul>{plan.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>{tier === 0 ? <a className="ss-secondary" href={content.ctas?.[0]?.href ?? "/free-ai-detector/"}>{content.ctas?.[0]?.label ?? s.reportCta}</a> : <p className="tier-unavailable">{s.salesPaused}</p>}</article>;
        })}</div></section>;
        if (section.id === "comparison") return <section id={section.id} className="pricing-section comparison-section" key={section.id}><h2>{section.title}</h2><p><InlineText text={section.body ?? ""} /></p>{section.table ? <><p className="table-checked">{s.lastChecked} <time dateTime={section.table.lastCheckedAt}>{section.table.lastCheckedAt}</time></p><DataTable table={section.table} /></> : null}</section>;
        if (section.id === "faq") return <section id={section.id} className="pricing-section pricing-faq" key={section.id}><h2>{section.title}</h2>{content.faq?.map((item) => <details key={item.question}><summary>{item.question}</summary><p><InlineText text={item.answer} /></p></details>)}</section>;
        return <section id={section.id} className="pricing-section trust-section" key={section.id}><h2>{section.title}</h2><p><InlineText text={section.body ?? ""} /></p>{section.items?.map((item) => <div key={item.title}><h3>{item.title}</h3><p><InlineText text={item.body ?? ""} /></p></div>)}</section>;
      })}
    </div></div></main><SiteFooter config={config} language={config.language} /></>;
}
