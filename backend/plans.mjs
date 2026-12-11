// Generated from the approved pricing contract (.shipsite/plan/pricing.md): the plans the pages sell.
// 2026-12-12: regenerated for the new contract (Pro $9.95 with a $1 first month,
// Studio $19.95; annual $99/$199 at the 17% rate) — replaces the stale
// Pro-$9.99/Team-$19.99 table left over from the previous plan.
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
        "saved_documents": 0,
        "pdf_export_downloads_per_month": 0,
        "batch_files_per_scan": 1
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
        "saved_documents": 100,
        "pdf_export_downloads_per_month": 50,
        "batch_files_per_scan": 5,
        "share_links": true
      },
      "entitlements": [
        "Your whole semester, saved: every scan is stored and re-openable in one click",
        "Download the flagged-up PDF report to hand in beside your draft",
        "Check up to 5 files in one go and share a read-only report link",
        "Everything in Free: on-device detection, no character cap"
      ],
      "checkout": "enabled",
      "intro_offer": {
        "kind": "first_period_price",
        "price_usd": 1,
        "label": "$1 for your first month — new customers only, then $9.95/mo, cancel anytime"
      }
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
        "saved_documents": 100,
        "pdf_export_downloads_per_month": 50,
        "batch_files_per_scan": 5,
        "share_links": true
      },
      "entitlements": [
        "Your whole semester, saved: every scan is stored and re-openable in one click",
        "Download the flagged-up PDF report to hand in beside your draft",
        "Check up to 5 files in one go and share a read-only report link",
        "Everything in Free: on-device detection, no character cap"
      ],
      "checkout": "enabled"
    },
    {
      "id": "studio",
      "name": "Studio",
      "billing_period": "month",
      "price_usd": 19.95,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "saved_documents": 1000,
        "pdf_export_downloads_per_month": "no cap",
        "batch_files_per_scan": 25,
        "share_links": true,
        "side_by_side_comparison": true
      },
      "entitlements": [
        "Grade a whole class in one sitting: check up to 25 files at once",
        "1,000 stored scans and PDF report downloads whenever you need them",
        "Compare two documents side by side and share read-only report links",
        "Everything in Pro and Free included"
      ],
      "checkout": "enabled"
    },
    {
      "id": "studio-annual",
      "name": "Studio",
      "billing_period": "year",
      "annual_of": "studio",
      "price_usd": 199,
      "most_popular": false,
      "limits": {
        "scans_per_month": "no cap",
        "saved_documents": 1000,
        "pdf_export_downloads_per_month": "no cap",
        "batch_files_per_scan": 25,
        "share_links": true,
        "side_by_side_comparison": true
      },
      "entitlements": [
        "Grade a whole class in one sitting: check up to 25 files at once",
        "1,000 stored scans and PDF report downloads whenever you need them",
        "Compare two documents side by side and share read-only report links",
        "Everything in Pro and Free included"
      ],
      "checkout": "enabled"
    }
  ]
};
