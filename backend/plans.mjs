// Generated from the approved pricing contract (.shipsite/plan/pricing.md): the plans the pages sell.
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
        "checks_per_month": 1000,
        "documents_per_month": 10,
        "batch_files_per_run": 1,
        "stored_reports": 0,
        "shareable_report_links_per_month": 0,
        "report_exports_per_month": 0,
        "seats": 1
      },
      "entitlements": [
        "Paste a draft of any length \u2014 no character cap, no sign-up \u2014 and see one overall score plus every sentence the check flags",
        "The check runs on your own device: your text never leaves your browser, and the page keeps working when you go offline",
        "Drop in one DOCX or TXT and get the same score and the same sentence flags"
      ],
      "checkout": "disabled"
    },
    {
      "id": "pro",
      "name": "Pro",
      "billing_period": "month",
      "price_usd": 9.99,
      "most_popular": true,
      "limits": {
        "checks_per_month": 5000,
        "documents_per_month": 100,
        "batch_files_per_run": 10,
        "stored_reports": 100,
        "shareable_report_links_per_month": 100,
        "report_exports_per_month": 100,
        "seats": 1
      },
      "entitlements": [
        "Every sentence you got flagged, marked up on your own paper and handed back as a report you can download as PDF or DOCX and send to a professor or an editor \u2014 ready within seconds of the check finishing",
        "A library that keeps every check you run this term, so you can re-open last week's draft and see whether your rewrite moved the score",
        "One shareable link per report, so a reader opens the flags on your document without downloading anything"
      ],
      "checkout": "enabled"
    },
    {
      "id": "pro-annual",
      "name": "Pro",
      "billing_period": "year",
      "price_usd": 99,
      "most_popular": false,
      "limits": {
        "checks_per_month": 5000,
        "documents_per_month": 100,
        "batch_files_per_run": 10,
        "stored_reports": 100,
        "shareable_report_links_per_month": 100,
        "report_exports_per_month": 100,
        "seats": 1
      },
      "entitlements": [
        "Every sentence you got flagged, marked up on your own paper and handed back as a report you can download as PDF or DOCX and send to a professor or an editor \u2014 ready within seconds of the check finishing",
        "A library that keeps every check you run this year, so you can re-open last week's draft and see whether your rewrite moved the score",
        "One shareable link per report, so a reader opens the flags on your document without downloading anything"
      ],
      "checkout": "enabled"
    },
    {
      "id": "team",
      "name": "Team",
      "billing_period": "month",
      "price_usd": 19.99,
      "most_popular": false,
      "limits": {
        "checks_per_month": 20000,
        "documents_per_month": 400,
        "batch_files_per_run": 50,
        "stored_reports": 500,
        "shareable_report_links_per_month": 400,
        "report_exports_per_month": 200,
        "seats": 3
      },
      "entitlements": [
        "Your whole stack of papers in one upload \u2014 up to 50 files at a time \u2014 with every report landing in one shared library a co-teacher or co-author can open",
        "200 report exports and 400 document checks a month, 500 stored reports, and 3 seats on the same library and the same bill",
        "A disputed flag reviewed by a human within one working day, by email"
      ],
      "checkout": "enabled"
    },
    {
      "id": "team-annual",
      "name": "Team",
      "billing_period": "year",
      "price_usd": 199,
      "most_popular": false,
      "limits": {
        "checks_per_month": 20000,
        "documents_per_month": 400,
        "batch_files_per_run": 50,
        "stored_reports": 500,
        "shareable_report_links_per_month": 400,
        "report_exports_per_month": 200,
        "seats": 3
      },
      "entitlements": [
        "Your whole stack of papers in one upload \u2014 up to 50 files at a time \u2014 with every report landing in one shared library a co-teacher or co-author can open",
        "200 report exports and 400 document checks a month, 500 stored reports, and 3 seats on the same library and the same bill",
        "A disputed flag reviewed by a human within one working day, by email"
      ],
      "checkout": "enabled"
    }
  ]
};
