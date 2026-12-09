/* Site CSS: the chrome, the inner pages and the page-specific pieces of each composition.
   Tokens (--background, --paper, --accent, --s1..--s9, --r-page, --r-ctl, the fonts) come from
   recipe-styles.ts; this sheet adds the aliases the Layout primitives read and the site's own parts. */

export const SITE_CSS = `:root{
  --text:var(--paper,#F8F7F1);
  --text-muted:#BFC9C3;
  --surface:var(--background,#0B2B26);
  --surface-alt:#0F332C;
  --line:rgba(248,247,241,.16);
  --rose-quiet:#E6C3CC;
  --ink:#16231F;
  --container:1160px;
  --space-section:clamp(48px,6vw,84px);
  --space-group:clamp(20px,2.4vw,32px);
  --space-related:12px;
}
html{scroll-behavior:smooth}
body{background:var(--background,#0B2B26);color:var(--paper,#F8F7F1);font-family:"Public Sans",system-ui,-apple-system,"Segoe UI",sans-serif;font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
h1,h2,h3,.brand-lockup{font-family:Spectral,Georgia,serif;font-weight:600;text-wrap:balance}
p{text-wrap:pretty}
a{color:inherit}
.skip-link{position:absolute;left:12px;top:-56px;z-index:60;padding:10px 16px;border-radius:var(--r-ctl,10px);background:var(--paper,#F8F7F1);color:#0B2B26;font-weight:600;text-decoration:none}
.skip-link:focus-visible{top:12px}

/* chrome */
.ss-header{background:var(--background,#0B2B26)}
.ss-header-row{min-height:72px}
.brand-lockup{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:var(--paper,#F8F7F1);text-decoration:none;font-size:1.2rem;letter-spacing:.01em}
.brand-lockup img{display:block;width:26px;height:26px}
.nav-link{display:inline-flex;align-items:center;min-height:44px;padding:0 2px;font-size:1rem;color:var(--paper,#F8F7F1);text-decoration:none;border-bottom:2px solid transparent}
.nav-link:hover{border-bottom-color:var(--accent,#D2385E)}
.nav-link:focus-visible{outline:2px solid var(--paper,#F8F7F1);outline-offset:3px;border-radius:4px}
.nav-link[aria-current="page"]{border-bottom-color:var(--accent,#D2385E);font-weight:600}
.header-cta{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:var(--r-ctl,10px);border:2px solid var(--paper,#F8F7F1);color:var(--paper,#F8F7F1);font-weight:600;text-decoration:none}
.header-cta:hover{background:var(--paper,#F8F7F1);color:#0B2B26}
.header-cta:focus-visible{outline:2px solid var(--accent,#D2385E);outline-offset:3px}
.ss-header-drawer .nav-link{min-height:44px}
.foot-group{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.foot-title{margin:0;font-family:"Public Sans",sans-serif;font-size:.8125rem;font-weight:700;letter-spacing:.02em;color:var(--text-muted)}
.foot-link{display:inline-flex;align-items:center;min-height:32px;color:var(--paper,#F8F7F1);text-decoration:none;font-size:.9375rem}
.foot-link:hover{text-decoration:underline}
.ss-footer .ss-footer-columns{gap:var(--space-group)}

/* page head */
.page-head{padding-block:clamp(32px,5vw,64px) var(--space-group);display:flex;flex-direction:column;gap:16px}
.page-head h1{font-size:clamp(2rem,3.4vw,2.75rem);line-height:1.14;margin:0;max-width:26ch}
.page-head .lede{margin:0;font-size:1.125rem;line-height:1.55;max-width:66ch;color:#E7E9E3}

/* home */
.hero{padding-block:clamp(24px,3.6vw,52px) 0}
.hero h1{font-size:clamp(2.1rem,4vw,3.1rem);line-height:1.1;margin:0;max-width:24ch}
.hero-lede{margin:14px 0 0;font-size:1.125rem;line-height:1.5;max-width:62ch;color:#E7E9E3}
.tool-slot{margin-top:clamp(24px,3vw,36px);padding-bottom:var(--space-section)}
.tool-note{margin:14px 0 0;font-size:.9375rem;color:var(--text-muted);max-width:70ch}

/* the sheet: the tool itself, on the pine ground */
.sheet{width:100%;max-width:100%;margin-top:18px;background:var(--paper,#F8F7F1);color:var(--paper-ink,#17231F);border-radius:var(--r-page,6px);padding:clamp(20px,3vw,32px);font-size:16px;box-shadow:0 1px 0 rgba(0,0,0,.06)}
.sheet-line{margin:0 0 20px;font-family:Spectral,Georgia,serif;font-size:17px;color:var(--paper-muted,#55665E)}
.sheet .field-label{display:block;font-size:14px;font-weight:600;margin:0 0 8px;letter-spacing:.01em}
.sheet textarea.field-input{display:block;width:100%;max-width:100%;min-height:150px;resize:vertical}
.sheet .field-hint{font-size:14px;color:var(--paper-muted,#55665E);margin:8px 0 0}
.controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px;margin-top:20px}
.threshold{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.threshold .slider-legend{font-size:15px}
.threshold-field{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600}
.field-number{width:72px;height:44px;border:1px solid var(--paper-edge,#C9CDC2);border-radius:var(--r-ctl,8px);padding:0 10px;font:600 16px "Public Sans",system-ui,sans-serif;color:var(--paper-ink,#17231F);background:#fff;appearance:textfield}
.field-number:hover{border-color:#8C9184}
.field-number:focus-visible{outline:2px solid #8E1B36;outline-offset:1px;border-color:#8E1B36}
.control-links{display:flex;align-items:center;gap:22px}
.btn-primary.submit{display:block;width:100%;min-width:0;min-height:48px;margin-top:18px}
.btn-primary.submit[data-ready="false"]{background:var(--rose-quiet);color:var(--ink);cursor:not-allowed}
.btn-primary.submit[data-ready="false"]:hover{background:var(--rose-quiet)}
.wait{margin-top:18px}
.wait .stage{font-size:15px;margin:0 0 8px}
.wait-note{font-size:14px;color:var(--paper-muted,#55665E);margin:10px 0 0}
.tool-error{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:16px 0 0;padding:10px 12px;border-radius:var(--r-ctl,8px);background:rgba(210,56,94,.1);border-left:3px solid var(--accent,#D2385E);color:#7A2137;font-size:15px}
.sheet .quiet{color:var(--paper-ink,#17231F)}
.sheet-credit{margin-left:auto;font-size:12.5px;line-height:1.3;color:var(--paper-muted,#55665E);max-width:15em;text-align:right}
.sheet .doc{display:flex;flex-direction:column;gap:2px;margin-top:20px}
.sheet .s-row{display:grid;grid-template-columns:minmax(0,1fr) 64px;column-gap:16px;align-items:start;padding:3px 0}
.sheet .s-row .s-text{grid-column:auto;font-family:Spectral,Georgia,serif;font-size:17px;line-height:1.55;overflow-wrap:anywhere}
.sheet .s-row .s-score{grid-column:auto;justify-self:end;text-align:right;font-size:14px;line-height:1.55;font-variant-numeric:tabular-nums;color:var(--paper-muted,#55665E);padding-top:5px}
.sheet .s-row.s--flag .s-text{background:rgba(210,56,94,.12);border-left:3px solid var(--accent,#D2385E);padding-left:10px;margin-left:-13px}
.sheet .s-row.s--flag .s-score{color:#8E1B36;font-weight:600}
.verdict{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;margin:0 0 6px;font-size:1.0625rem}
.verdict-num{font-family:Spectral,Georgia,serif;font-size:52px;line-height:1;font-weight:600}
.verdict-tally{margin:0;font-size:15px;color:var(--paper-muted,#55665E)}
.result-foot{margin:18px 0 0;font-size:14px;color:var(--paper-muted,#55665E)}
.prose p{margin:0 0 1em;font-size:1.0625rem;line-height:1.65;max-width:80ch}
.prose p:last-child{margin-bottom:0}
.prose a{color:var(--paper,#F8F7F1);text-decoration:underline;text-underline-offset:3px}
.prose a:hover{color:#fff}
.prose h3{margin:1.2em 0 .4em;font-size:1.2rem}
.faq-list{display:flex;flex-direction:column;gap:20px;max-width:80ch;margin:0}
.faq-item{margin:0}
.faq-q{font-weight:600;font-size:1.0625rem;margin:0 0 6px}
.faq-a{margin:0;color:#E7E9E3}
.closing-line{margin:0;font-size:1.0625rem;max-width:62ch}
.back-to-tool{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:var(--r-ctl,10px);background:var(--paper,#F8F7F1);color:#0B2B26;font-weight:700;text-decoration:none}
.back-to-tool:hover{background:#fff}

/* plans */
.plans{align-items:stretch}
.billing-switch{display:inline-flex;align-self:flex-start;width:fit-content;gap:4px;padding:4px;margin:0 0 22px;border-radius:999px;background:rgba(248,247,241,.10)}
.billing-switch button{appearance:none;border:0;background:transparent;color:var(--paper,#F8F7F1);font:inherit;font-size:.9375rem;font-weight:600;min-height:44px;padding:0 22px;border-radius:999px;cursor:pointer}
.billing-switch button:hover{background:rgba(248,247,241,.18)}
.billing-switch button:active{background:rgba(248,247,241,.28)}
.billing-switch button[aria-pressed="true"]{background:var(--paper,#F8F7F1);color:#0B2B26}
.billing-switch button:focus-visible{outline:3px solid var(--accent,#D2385E);outline-offset:2px}
.plan-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));align-items:stretch}
.plan-grid[hidden]{display:none}
.plan{display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:var(--r-page,16px);background:var(--surface-alt,#0F332C);color:var(--paper,#F8F7F1)}
.plan[data-featured]{background:var(--paper,#F8F7F1);color:#16231F}
.plan[data-featured] .plan-title{padding-bottom:2px}
.plan-badge{align-self:flex-start;margin:0;padding:3px 11px;border-radius:999px;background:var(--accent,#D2385E);color:#fff;font-family:"Public Sans",sans-serif;font-size:.8125rem;font-weight:700}
.plan-title{margin:0;font-family:"Public Sans",sans-serif;font-size:1.0625rem;font-weight:700;letter-spacing:.01em}
.plan-price{display:flex;flex-direction:column;gap:4px;margin:0}
.plan-figure{font-family:Spectral,Georgia,serif;font-size:2.15rem;font-weight:600;line-height:1.05;font-variant-numeric:tabular-nums}
.plan-terms{font-size:.875rem;line-height:1.45;color:var(--text-muted);max-width:34ch}
.plan[data-featured] .plan-terms{color:#41524B}
.plan-includes{margin:0;font-size:.9375rem;line-height:1.55;color:#E7E9E3}
.plan[data-featured] .plan-includes{color:#2B3A35}
.table-wrap{overflow-x:auto;max-width:100%}
.compare{width:100%;border-collapse:collapse;font-size:.9375rem}
.compare th,.compare td{padding:12px 14px;text-align:left;vertical-align:top}
.compare thead th{font-weight:700}
.compare tbody tr:nth-child(odd){background:rgba(248,247,241,.05)}

/* contact */
.contact-card{background:var(--paper,#F8F7F1);color:#16231F;border-radius:var(--r-page,16px);padding:clamp(20px,3vw,32px);display:flex;flex-direction:column;gap:18px;max-width:640px}
.field{display:flex;flex-direction:column;gap:6px}
.field label{font-weight:600;font-size:.9375rem}
.field input,.field textarea{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:var(--r-ctl,10px);border:1px solid #55705F;background:#fff;color:#0B2B26;font:inherit;font-size:1rem}
.field textarea{min-height:160px;resize:vertical}
.field input:focus-visible,.field textarea:focus-visible{outline:3px solid var(--accent,#D2385E);outline-offset:2px}
.form-status{margin:0;font-size:.9375rem;min-height:1.4em;color:#41524B}
.contact-submit{border:0;border-radius:var(--r-ctl,10px);background:var(--accent,#D2385E);color:#fff;font:inherit;font-weight:700;min-height:48px;padding:0 22px;cursor:pointer}
.contact-submit:hover{background:#B92C4F}
.contact-submit:active{background:#9E2242}
.contact-submit:focus-visible{outline:3px solid #16231F;outline-offset:2px}
.contact-submit[aria-busy="true"]{opacity:.75;cursor:progress}
.contact-aside{display:flex;flex-direction:column;gap:12px;max-width:38ch}
.contact-aside h2{margin:0;font-size:1.05rem;font-family:"Public Sans",sans-serif;font-weight:700}
.contact-aside p,.contact-aside li{margin:0;font-size:.9375rem;line-height:1.55;color:#E7E9E3}
.contact-aside ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px}

/* legal documents */
.legal-head{padding-block:clamp(28px,4vw,56px) var(--space-group);display:flex;flex-direction:column;gap:14px}
.legal-head h1{margin:0;font-size:clamp(1.9rem,3vw,2.5rem);line-height:1.15}
.legal-head p{margin:0;max-width:70ch;font-size:1.0625rem;color:#E7E9E3}
.legal-updated{margin:0;font-size:.875rem;color:var(--text-muted)}
.legal-page .ss-section{padding-block:clamp(24px,3vw,36px)}
.legal-page .ss-section:not(.ss-band)+.ss-section:not(.ss-band){padding-block-start:0}
.legal-page h2{font-size:clamp(1.25rem,2vw,1.5rem);margin:0}
.legal-page .ss-lead{font-size:1.0625rem;line-height:1.65;font-weight:400;color:#E7E9E3;max-width:80ch}
.legal-page .ss-points{margin-top:8px}
.legal-page .ss-point{font-size:1rem}
.note{max-width:80ch;font-size:1.0625rem;line-height:1.65;margin:0}

@media (max-width:1023px){
  .ss-header-row{min-height:64px}
  .header-cta{padding:0 14px;font-size:.9375rem}
}
@media (max-width:719px){
  .page-head h1,.hero h1{font-size:clamp(1.75rem,7vw,2.2rem)}
  .hero-lede,.page-head .lede{font-size:1.0625rem}
  .plan{padding:20px}
  /* the phone first screen: the field, the settings and the start stay above the fold */
  .hero{padding-block:18px 0}
  .hero-lede{margin-top:10px}
  .tool-slot{margin-top:16px}
  .sheet{margin-top:14px;padding:16px 16px 18px}
  .sheet-line{margin:0 0 12px;font-size:16px}
  .sheet .field-label{margin-bottom:6px}
  .sheet textarea.field-input{min-height:104px}
  .sheet .field-hint{margin-top:6px;font-size:13px}
  .controls{margin-top:12px;flex-direction:column;align-items:stretch;gap:6px}
  .control-links{flex-wrap:wrap;gap:4px 18px}
  .control-links .quiet{display:inline-flex;align-items:center;min-height:40px}
  .btn-primary.submit{margin-top:12px}
  .sheet-credit{margin-left:0;flex-basis:100%;max-width:none;text-align:left;font-size:12.5px}
  /* a four-column comparison at phone width: tighter cells, so no column is cut off */
  .table-wrap{margin-inline:0}
  .compare{font-size:.8125rem}
  .compare th,.compare td{padding:8px 6px}
  .compare th:first-child,.compare td:first-child{padding-left:0}
  .compare th:last-child,.compare td:last-child{padding-right:0}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

import type { ReactNode } from "react";

/** The site's own stylesheet, hoisted into the head once per page. */
export function SiteStyles(): ReactNode {
  return (
    <style href="shipsite-site" precedence="default">
      {SITE_CSS}
    </style>
  );
}
