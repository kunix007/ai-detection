// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, states and errors, the chrome's words,
// the contact form. Pages pass uiStringsFor(language) to client tools as
// props; a client component never imports lib/site-config.

export type UiStrings = typeof en;

const en = {
  // — chrome —
  skipToContent: "Skip to content",
  reportCta: "Check text with the free detector",
  salesPaused: "Paid subscriptions are not on sale right now. The complete on-screen result and text report remain free.",
  lastChecked: "Last checked",
  billingPeriod: "Billing period",
  monthly: "Monthly",
  annual: "Yearly",
  perMonth: "/ month",
  perMonthAnnual: "/ month, billed yearly",
  recommended: "Recommended",
  contactFormLabel: "Send a message",
  sendMessage: "Send message",
  contactEmailAddress: "hello@ai-detection.com",
  contactName: "Your name (optional)",
  contactEmail: "Email for a reply",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSuccess: "Your message was stored and sent to the site owner.",
  contactError: "The message could not be stored. Please try again or email hello@ai-detection.com.",
  openMenu: "Menu",
  closeMenu: "Close menu",
  primaryNav: "Main navigation",
  brandName: "AI Detection",
  copyright: "© {year} AI Detection. Independent — not affiliated with the checkers compared on this site.",

  // — the checker's first screen —
  textLabel: "Text to check",
  textPlaceholder: "Paste text here…",
  chooseFile: "Choose file",
  replaceFile: "Choose a different file",
  fileHint: "PDF, DOCX or TXT — checked on your device",
  fileChosen: "Chosen: {name}",
  checkFile: "Check this file",
  checkFileEmpty: "Choose a file first",
  checkAFile: "Check a file instead",
  charCount: "{count} characters · no limit",
  clear: "Clear",
  trySample: "Try a sample text",
  trySampleNext: "Try another sample — {title}",

  primaryNotReady: "Paste text to check",
  primaryReady: "Analyze this text",
  primaryWorking: "Checking…",
  privacyLine: "Nothing is uploaded — the check runs in your browser.",

  progressTitle: "Checking your text",
  workLoadStart: "Loading the on-device checker — first run only, then it stays in your browser.",
  workLoad: "Downloading the checker — {loaded} of {total} MB.",
  workRead: "Reading your file — page {page} of {pages}.",
  workReadSimple: "Reading your text.",
  workScore: "Scoring part {done} of {total}.",
  barLabel: "Check progress",

  emptyError: "Paste some text to check first.",
  errUnsupported: "That file type isn't supported — use a PDF, DOCX or TXT file.",
  errTooLarge: "That file is over 30 MB — try a smaller one.",
  errEmptyFile: "No readable text in that file.",
  errUnreadable: "That file could not be read — it may be damaged or protected.",
  errModel: "The on-device checker could not load — check your connection and try again.",
  errGeneric: "Something went wrong — try again.",
  retry: "Try again",

  resultHeading: "Your result",
  overallLabel: "Overall AI probability",
  bandLow: "Likely human",
  bandMixed: "Mixed signals",
  bandHigh: "Likely AI",
  legendHeading: "How to read the result",
  legendLow: "Plain, grey score — likely human writing",
  legendMixed: "Ink score — mixed signals",
  legendHigh: "Highlighted — likely AI writing",
  flaggedCount: "{flagged} of {total} sentences read as machine-written.",
  disclaimer: "A score is an estimate, not evidence of cheating.",
  shortCaveat: "Short inputs are hard to judge — treat this score with care.",
  modelNote: "RoBERTa classifier, {backend} — on your device.",
  reasonLabel: "Why flagged",
  sentenceScoreLabel: "AI probability",
  downloadReport: "Download report (.txt)",
  savedNote: "Report saved.",
  faqHeading: "Frequently asked questions",

  // — sample chips (labels for lib/sample-texts.ts entries) —
  sampleHuman1: "Three Men in a Boat, 1889",
  sampleHuman2: "Pride and Prejudice, 1813",
  sampleHuman3: "Little Women, 1868",
  sampleAi1: "AI-style workplace memo",
  sampleAi2: "AI-style remote-work essay",
  sampleAi3: "AI-style wellness advice",

  // — contact form —
  formHeading: "Write to us",
  emailLabel: "Your email",
  emailPlaceholder: "you@example.com",
  messageLabel: "Your message",
  messagePlaceholder: "Tell us what happened, and what you expected.",
  send: "Send message",
  sending: "Sending…",
  sent: "Thanks — your message is stored. Replies go to {email}.",
  sendInvalid: "Add your email and a short message first.",
  sendFailed: "That didn't send — check your connection and try again.",
};

export const uiStrings: Record<string, UiStrings> = {
  en,
};

export function uiStringsFor(language?: string): UiStrings {
  return uiStrings[language?.toLowerCase() ?? "en"] ?? en;
}

/** "Downloading — {loaded} of {total} MB" + {loaded: 34, total: 121} → filled line. */
export function formatMessage(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole,
  );
}
