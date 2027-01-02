// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipToTool: "Skip to the draft check",
  skip: "Skip to the draft check",
  navLabel: "Pages",
  menuOpen: "Menu",
  menuClose: "Close menu",
  openMenu: "Menu",
  closeMenu: "Close menu",
  credit: "Made with ShipSite",
  draftLabel: "Text to check",
  draftHint: "Paste a paragraph or a whole essay. The counter is only a guide.",
  draftPlaceholder: "Paste your draft…",
  draftPlaceholderChatgpt: "Paste the passage you think came from ChatGPT — an email, a report paragraph, a product description…",
  draftPlaceholderStudents: "Paste the draft you are about to submit — a paragraph is enough to start.",
  draftPlaceholderTeachers: "Paste a passage from a student submission — 150 to 400 words gives the readiest margin.",
draftPlaceholderEssays: "Paste your essay — introduction through conclusion; a single section works too, but the whole draft scores most honestly.",
  fileLabel: "…or choose a PDF, DOCX or TXT file",
  fileLabelFirst: "Choose a PDF, DOCX or TXT file",
  filePrimary: "Extract and score file",
  fileChoose: "Choose file",
  fileHint: "TXT, DOCX or PDF. The words stay in this tab.",
  fileChosen: "File chosen: {name}",
  fileClear: "Remove file",
  thresholdLabel: "Flag from",
  thresholdValue: "{value}%",
  sampleAction: "Use sample text",
  sampleCredit: "Sample draft released under CC0 1.0; paste your own to check it.",
  fileReading: "Reading the file",
  clearAction: "Clear",
  checkReady: "Check this draft",
  checkNeedText: "Paste some text to check",
  checkWorking: "Checking this draft",
  stopCheck: "Stop",
  stageLoad: "Downloading the model",
  stageSplit: "Splitting sentences",
  stageScore: "Scoring each sentence",
  stageOverall: "Writing the overall percentage",
  progressLabel: "Draft check progress",
  legendMachine: "Machine-like",
  legendHuman: "Human-like",
  legendUncertain: "Uncertain",
  overallLabel: "Overall",
  marginLabel: "Margin score",
  marginScore: "Margin score {value}%",
  sentenceReason: "Why this sentence is marked",
  reasonMachine: "This sentence scores above the threshold, so it is marked machine-like. A mark is a cue to reread, not proof.",
  reasonHuman: "This sentence scores below the human side of the threshold, so it is marked human-like. A mark is a cue to reread, not proof.",
  reasonUncertain: "This sentence sits near the threshold, so it is marked uncertain. A mark is a cue to reread, not proof.",
  emptyError: "Paste some text into the sheet first, then run the check.",
  extractError: "This file has no readable text. Try a TXT, DOCX or PDF that contains words.",
  unsupportedError: "This file type cannot be read here. Choose a TXT, DOCX or PDF.",
  tooLargeError: "This file is over {limit}. Pick a smaller one.",
  modelError: "The checker could not finish in this browser. Reload the page and try again.",
  privacyLine: "Your text stays on this device: nothing is uploaded.",
  uncertainLine: "A percentage is a cue, not a verdict. No detector is evidence for a grade, a scholarship or a visa.",
  methodLink: "How a sentence is scored",
  falsePositiveLine: "A detector can mark fluent non-native English as machine-like. Read the mark, then decide.",
  downloadMarks: "Download marks",
  checkAgain: "Check another draft",
  optionsToggle: "Adjust the check: flag threshold, sample text, clear",
  characterCount: "{count} characters",
  sentenceCount: "{count} sentences",
  comingSoon: "Coming soon",
  signIn: "Sign in",
  signOut: "Sign out",
  upgrade: "Upgrade",
  managePlan: "Manage subscription",
  accountMenu: "Account",
  accountPlan: "Plan: {name}",
  offerTitle: "Keep this draft: save the check, export the PDF",
  offerBullet1: "Every check stays saved and re-openable in one click — Pro keeps 90 days of history",
  offerBullet2: "Download the flagged-up PDF report to hand in beside your draft",
  offerBullet3: "Batch-check up to 10 files in one scan",
  offerFreeLimits: "The free plan saves no history and exports no PDF. Copy the marked text out if you need a record.",
  offerButton: "Get Pro — $9.95/month",
  offerTerms: "Pro is $9.95/month or $99/year. Cancel anytime.",
  shortWarning: "A passage this short gives a less reliable percentage; read the marks, don't lean on the number.",
  contactName: "Your name",
  contactEmail: "Email",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending",
  contactSent: "Message stored. We will reply to the address you gave.",
  contactFailed: "The message was not stored. Try again in a moment.",
  footerBlurb: "AI Detection marks your own draft sentence by sentence, in the browser, before anything is submitted.",
  lastUpdated: "Last updated: {date}",
  builtWith: "Built with ShipSite",
  footerNote: "A mark is a cue to reread, not a charge.",
  turnitinScoreLabel: "AI-generated text: {value}%",
  turnitinAsteriskNote: "A score under 20% shows an asterisk: low confidence, not a clean result.",
  turnitinLegendFlagged: "Blue: likely AI-written or AI-modified",
  turnitinLegendPlain: "No highlight: read as human writing",
  turnitinFigureCaption:
    "A schematic of the report this page describes: one percentage above, the qualifying prose below, and blue flags clustered where template prose concentrates — introduction, one transition, conclusion.",
} satisfies Record<string, string>;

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

/** Fill "{name}" slots: formatMessage(t.tooLargeError, { limit: "12 MB" }). */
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

/** "2026-12-11" → "December 11, 2026", fixed to UTC so the static export and
 * any later hydration render the same words. Unparseable input falls back to
 * the ISO date itself rather than hiding the marker. */
export function formatLastUpdated(iso: string, language: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language || "en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date);
}
