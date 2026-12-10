const primary = {
  skip: "Skip to the check",
  navOpen: "Open menu",
  navClose: "Close menu",
  textLabel: "Text to check",
  textHint: "Paste the draft. Nothing is uploaded.",
  textPlaceholder: "Paste a paragraph, an essay, or a whole page.",
  fileLabel: "Or open a file",
  chooseFile: "Choose a PDF, DOCX or TXT file",
  fileChosen: "File ready: {name}",
  thresholdLabel: "Flag sentences at or above",
  thresholdValue: "{n}%",
  sample: "Use sample text",
  clear: "Clear",
  checkWait: "Paste text or choose a file",
  checkReady: "Check this draft",
  checking: "Reading the draft",
  progressExtract: "Extracting the text",
  progressScore: "Scoring each sentence",
  resultOverall: "Overall, machine-written patterns",
  resultCount: "{flagged} of {total} sentences flagged",
  resultWords: "{words} words",
  marginFlag: "Flagged",
  marginClear: "Clear",
  again: "Check another draft",
  errorEmpty: "Paste some text, or choose a file that has a text layer.",
  errorTooLarge: "That file is over 8 MB. Split it and check the part you are handing in.",
  errorUnsupported: "Open a PDF, DOCX or TXT file. Other formats are not read.",
  errorUnreadable: "That file could not be read. If it is a scan, paste the text instead.",
  errorGeneric: "The check stopped. Try again, or paste the text directly.",
  waitNote: "A free check runs in this tab. Pro keeps the report.",
  offerTitle: "Keep this report",
  offerBody: "The score stays on this screen. Pro saves it, exports a marked file, and shares a link.",
  offerBullet1: "Saved reports, a marked-file export, and a share link",
  offerBullet2: "200 checks a month, files up to 8 MB",
  offerBullet3: "Cancel any time from the billing portal",
  offerButton: "Save reports on Pro, $9.99 first month",
  offerTerms: "Then $9.99 a month. Cancel any time.",
  notNow: "Not now",
  sampleCredit: "Sample is public-domain prose, not a model output.",
  footerNote: "Scores are a second opinion, not proof of who wrote a sentence.",
  contactSending: "Sending",
  contactSent: "Message stored. A reply goes to the address you gave.",
  contactFail: "The message was not stored. Try again in a moment.",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  contactSend: "Send the message",
  priceMonthly: "Monthly",
  priceYearly: "Yearly",
  priceSave: "Save {n}",
  billedYear: "Billed {amount} a year",
  perMonth: "/ month",
  currentPlan: "Current plan",
  startFree: "Start on the free check",
  recommended: "Most writers start here",
  faqTitle: "Questions",
  onThisPage: "On this page",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
