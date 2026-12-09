"use client";

import { useState } from "react";
import { RichText } from "./RichText";

type PlanItem = { title?: string; text?: string; body?: string };

type Plan = {
  key: string;
  name: string;
  badge?: string;
  price: string;
  priceNote?: string;
  features?: string;
  free?: boolean;
  yearly?: boolean;
};

const AMOUNT = /\$[\d,]+(?:\.\d+)?/;

/** Splits one approved plan paragraph into its figure, its terms and its list of what is included. */
function readPlan(item: PlanItem, index: number): Plan {
  const rawTitle = (item.title ?? "").trim();
  const [name, ...badgeParts] = rawTitle.split(/\s+—\s+/);
  const badge = badgeParts.join(" — ") || undefined;
  const body = (item.text ?? item.body ?? "").trim();
  const cut = body.search(/\.\s/);
  const first = cut > 0 ? body.slice(0, cut + 1) : body;
  const features = cut > 0 ? body.slice(cut + 2).trim() : undefined;
  const amount = first.match(AMOUNT)?.[0] ?? "";
  const note = amount ? first.replace(amount, "").replace(/^[\s,]+/, "").replace(/[.\s]+$/, "") : first;
  return {
    key: `${index}-${rawTitle}`,
    name: name.trim(),
    badge,
    price: amount,
    priceNote: note || undefined,
    features,
    free: /free/i.test(name),
    yearly: /year/i.test(rawTitle) || /billed\s+\$[\d,.]+\s+a\s+year/i.test(first),
  };
}

/**
 * The plans, side by side and scannable: the figure the buyer pays first, what it includes under it, and the
 * monthly / yearly switch above them. Sales are held, so no plan carries a buy button.
 */
export default function PlanCards({ items }: { items: PlanItem[] }) {
  const plans = items.map(readPlan);
  const free = plans.filter((plan) => plan.free);
  const monthly = [...free, ...plans.filter((plan) => !plan.free && !plan.yearly)];
  const yearly = [...free, ...plans.filter((plan) => plan.yearly)];
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");

  const render = (list: Plan[], hidden: boolean) => (
    <div className="plan-grid" hidden={hidden}>
      {list.map((plan) => (
        <article key={plan.key} className="plan" data-featured={plan.badge ? "" : undefined}>
          {plan.badge ? <p className="plan-badge">{plan.badge}</p> : null}
          <h3 className="plan-title">{plan.name}</h3>
          <p className="plan-price">
            {plan.price ? <span className="plan-figure">{plan.price}</span> : null}
            {plan.priceNote ? <span className="plan-terms">{plan.priceNote}</span> : null}
          </p>
          {plan.features ? <p className="plan-includes"><RichText text={plan.features} /></p> : null}
        </article>
      ))}
    </div>
  );

  return (
    <>
      <div className="billing-switch" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={period === "monthly"} onClick={() => setPeriod("monthly")}>
          Monthly
        </button>
        <button type="button" aria-pressed={period === "yearly"} onClick={() => setPeriod("yearly")}>
          Yearly
        </button>
      </div>
      {render(monthly, period !== "monthly")}
      {render(yearly, period !== "yearly")}
    </>
  );
}
