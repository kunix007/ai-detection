// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.

/** Every string the site's code uses, in the primary language. */
const primary = {
  brandName: "AI Detection",
  skipToTool: "Skip to the text checker",
  skipToContent: "Skip to content",
  menu: "Menu",
  navLabel: "Main",
  footerLegalLabel: "Legal",
  copyright: "© {year} AI Detection",

  // The sheet, before a run.
  toolSheetLine: "Paste your draft. The check runs in this tab; nothing is uploaded.",
  toolLabel: "Text to check",
  toolPlaceholder: "Paste an essay, an email, a story or a whole chapter. Any length.",
  toolExampleSource: "Paste the draft you want checked. Any length works.",
  toolHint: "Every sentence gets its own score. Anything over the threshold is flagged.",
  toolThresholdLabel: "Flag sentences over",
  toolThresholdUnit: "%",
  toolUseSample: "Use sample text",
  toolSampleCredit: "The sample is a short AI-style paragraph written for this checker.",
  toolClear: "Clear",
  toolStart: "Check this text",
  toolStartEmpty: "Add text to check",
  toolRunning: "Checking…",

  // The wait.
  stageDownload: "Downloading the detector — {percent}%",
  stageLoad: "Starting the detector in this tab…",
  stageScore: "Scoring sentences — {percent}%",
  toolFirstRun: "The first check downloads the detector once (34 MB); after that it starts at once.",
  toolProgressLabel: "Check progress",

  // The result.
  toolOverall: "Overall AI-likelihood: {percent}%",
  toolTally: "Sentences scored: {count}. Flagged: {flagged} over the {threshold}% threshold.",
  toolNoFlags: "No sentence is over the threshold. Lower it to read the scores that came closest.",
  toolResultLabel: "Sentence by sentence scores",
  toolSentenceScore: "AI-likelihood {percent} percent",
  toolScrollHint: "Sentence scores",

  // Errors sit beside the control that caused them.
  toolWordsChecked: "Words checked: {count}",

  // The chrome and the pages around the tool.
  headerCta: "Check your text",
  footerProductLabel: "Product",
  footerLegalGroupLabel: "Trust and legal",
  contactName: "Your name",
  contactEmail: "Your email",
  contactMessage: "Your message",
  contactSubmit: "Send message",
  contactSending: "Sending…",
  contactSent: "Message stored. A person reads it and replies to the email you gave.",
  contactFailed: "The message did not reach us. Try again in a moment.",
  contactRequired: "Write a message and an email address so we can reply.",

  toolErrorEmpty: "Paste some text first, then run the check.",
  toolErrorLoad: "The detector could not start in this browser. Reload the page to try again.",
  toolRetry: "Try again",
  toolEmptyOutput: "The detector returned no score for this text. Try a longer passage.",
};

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
