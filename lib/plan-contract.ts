// Prices and limits from the approved plan contract (monetization/1.3).
// Pages render these; they never type a dollar amount by hand.

export type PlanTier = {
  id: string;
  name: string;
  billingPeriod: "none" | "month" | "year";
  priceUsd: number;
  introPriceUsd?: number;
  /** Monthly document allowance as the contract states it, e.g. "200 documents". */
  usagePerMonth: string;
  limits: {
    /** Free only: the contract states saved documents and exported reports as 0. Paid tiers state a monthly document allowance instead. */
    documentsSaved?: number;
    reportsExported?: number;
    /** Absent on Free: the contract gives that tier no saved history. */
    historyDays?: number;
    maxCharsPerScan: number;
  };
};

export const PLAN_TIERS: PlanTier[] = [
  {
    id: "free",
    name: "Free",
    billingPeriod: "none",
    priceUsd: 0,
    usagePerMonth: "no cap on detection runs",
    limits: { documentsSaved: 0, reportsExported: 0, maxCharsPerScan: 15000 },
  },
  {
    id: "pro",
    name: "Pro",
    billingPeriod: "month",
    priceUsd: 9.99,
    introPriceUsd: 1,
    usagePerMonth: "200 documents",
    limits: { historyDays: 90, maxCharsPerScan: 50000 },
  },
  {
    id: "pro-annual",
    name: "Pro",
    billingPeriod: "year",
    priceUsd: 99,
    usagePerMonth: "200 documents",
    limits: { historyDays: 90, maxCharsPerScan: 50000 },
  },
  {
    id: "teacher",
    name: "Teacher",
    billingPeriod: "month",
    priceUsd: 19.99,
    usagePerMonth: "1000 documents",
    limits: { historyDays: 365, maxCharsPerScan: 50000 },
  },
  {
    id: "teacher-annual",
    name: "Teacher",
    billingPeriod: "year",
    priceUsd: 199,
    usagePerMonth: "1000 documents",
    limits: { historyDays: 365, maxCharsPerScan: 50000 },
  },
];

export function planTier(id: string): PlanTier {
  const tier = PLAN_TIERS.find((item) => item.id === id);
  if (!tier) throw new Error(`unknown plan tier: ${id}`);
  return tier;
}

/** USD from the contract, never a hand-typed price string. */
export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
