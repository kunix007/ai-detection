// Generated from the approved pricing contract (.shipsite/plan/pricing.md): the plans the pages sell.
// 2027-01-02: regenerated for the renamed contract — Teams replaces Studio at the same
// $19.95/month, annual $99/$199 at the 17% rate, and the $1 first-month entry offer is gone
// (this contract has no entry offer). Quotas are the contract's own: report exports per month,
// batch files per scan, history days, seats.
export const TIERS = {
  "project": "prj_a9d29b75-4db",
  "plans": [
    {
      "id": "free",
      "name": "Free",
      "billing_period": "none",
      "price_usd": 0,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "report_exports_per_month": 0,
        "batch_files_per_scan": 1,
        "history_days": 0,
        "seats": 1
      },
      "entitlements": [
        "Paste text or upload a PDF, DOCX or TXT file and get an overall AI-probability score with every flagged sentence highlighted",
        "Everything runs in your browser: your text and files never leave your device",
        "No sign-in and no character cap to run your first check"
      ],
      "checkout": "disabled"
    },
    {
      "id": "pro",
      "name": "Pro",
      "billing_period": "month",
      "price_usd": 9.95,
      "most_popular": true,
      "limits": {
        "scans_per_month": "no cap",
        "report_exports_per_month": 50,
        "batch_files_per_scan": 10,
        "history_days": 90,
        "seats": 1
      },
      "entitlements": [
        "90 days of history: every check stays saved and re-openable",
        "Export the flagged-up PDF report to hand in beside your draft",
        "Check up to 10 files in one batch scan",
        "Everything in Free: on-device detection, no character cap"
      ],
      "checkout": "enabled"
    },
    {
      "id": "pro-annual",
      "name": "Pro",
      "billing_period": "year",
      "annual_of": "pro",
      "price_usd": 99,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "report_exports_per_month": 50,
        "batch_files_per_scan": 10,
        "history_days": 90,
        "seats": 1
      },
      "entitlements": [
        "90 days of history: every check stays saved and re-openable",
        "Export the flagged-up PDF report to hand in beside your draft",
        "Check up to 10 files in one batch scan",
        "Everything in Free: on-device detection, no character cap"
      ],
      "checkout": "enabled"
    },
    {
      "id": "teams",
      "name": "Teams",
      "billing_period": "month",
      "price_usd": 19.95,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "report_exports_per_month": 300,
        "batch_files_per_scan": 50,
        "history_days": 365,
        "seats": 5
      },
      "entitlements": [
        "Five seats: a department checks together",
        "300 report exports a month",
        "Up to 50 files in one batch scan",
        "A full year of history, saved and re-openable",
        "Everything in Pro and Free included"
      ],
      "checkout": "enabled"
    },
    {
      "id": "teams-annual",
      "name": "Teams",
      "billing_period": "year",
      "annual_of": "teams",
      "price_usd": 199,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "report_exports_per_month": 300,
        "batch_files_per_scan": 50,
        "history_days": 365,
        "seats": 5
      },
      "entitlements": [
        "Five seats: a department checks together",
        "300 report exports a month",
        "Up to 50 files in one batch scan",
        "A full year of history, saved and re-openable",
        "Everything in Pro and Free included"
      ],
      "checkout": "enabled"
    }
  ]
};

// The contract names no release_authority pause and site config sets publicSalesAllowed true:
// sales are open. Flip this (and the config) together if the owner pauses sales again.
export const SALES_OPEN = true;

export function tierById(id) {
  return TIERS.plans.find((plan) => plan.id === id) || null;
}

export function paidTiers() {
  return TIERS.plans.filter((plan) => plan.checkout === "enabled");
}
