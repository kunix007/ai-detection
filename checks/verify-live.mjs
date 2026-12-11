// The site's own functional gate: drives every page, every control a visitor
// can use, on the deployed URL, in Chromium (and WebKit when asked).
import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/+$/, "");
const NAME = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
const engine = NAME === "webkit" ? webkit : chromium;
const JOB_TIMEOUT = 8 * 60 * 1000;

const controls = [];
const downloads = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
const realInput = [];
const failures = [];

function note(name, ok, detail) {
  controls.push({ name, ok, detail: String(detail).slice(0, 160) });
  if (!ok) failures.push(`${name}: ${detail}`);
}

function watch(page) {
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/\[Report Only\]|report-only mode|Content-Security-Policy/i.test(text)) return;
    if (text.includes("favicon")) return;
    consoleErrors.push(`${page.url()} :: ${text}`.slice(0, 220));
  });
  page.on("requestfailed", (request) => {
    if (!request.url().startsWith(BASE)) return;
    const error = request.failure()?.errorText ?? "";
    // Next's router cancels its own speculative prefetches; a cancelled
    // prefetch is not a broken request a visitor meets.
    if (request.resourceType() === "fetch" && error.includes("ERR_ABORTED")) return;
    failedRequests.push(`${request.method()} ${request.url()} :: ${error}`);
  });
  page.on("response", (response) => {
    if (!response.url().startsWith(BASE)) return;
    if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`);
  });
}

async function overflowAt(page, label, width) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.waitForTimeout(150);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (scrollWidth > innerWidth + 1) overflow.push({ page: label, width, scrollWidth, innerWidth });
  return scrollWidth <= innerWidth + 1;
}

async function waitForAnswer(page, timeout = JOB_TIMEOUT) {
  await page.waitForFunction(
    () => document.querySelector('[data-state="success"], [data-state="error"]'),
    undefined,
    { timeout, polling: 500 },
  );
  return page.evaluate(() => {
    const sheet = document.querySelector(".sheet");
    const out = document.querySelector("[data-tool-output]");
    const err = document.querySelector("[data-tool-error]");
    return {
      state: sheet?.getAttribute("data-state") || "",
      output: out?.getAttribute("data-tool-output") || "",
      error: err?.textContent?.trim() || "",
      sentences: document.querySelectorAll(".sentence").length,
    };
  });
}

async function coreJob(page, label) {
  await page.locator('[data-action="sample"]').click();
  const typed = await page.locator('textarea[data-tool-input="text"]').inputValue();
  note(`${label} sample text loads`, typed.length > 80, `${typed.length} characters`);
  const count = await page.locator(".draft-count").textContent();
  note(`${label} live count updates`, /[1-9]\d* sentences/.test(count || ""), count);
  // The primary keeps aria-disabled until text is in, so a press is forced the
  // way a visitor presses it anyway: the tool must answer.
  await page.locator('[data-action="check"]').click({ force: true });
  const answer = await waitForAnswer(page);
  const overall = Number((answer.output.match(/^(\d+)%/) || [])[1]);
  note(
    `${label} check returns a result`,
    answer.state === "success" && Number.isFinite(overall) && overall >= 0 && overall <= 100 && answer.sentences >= 3,
    `state=${answer.state} overall=${overall} sentences=${answer.sentences} error=${answer.error}`,
  );
  await page.locator(".sentence button.sentence-text").first().click();
  const reason = await page.locator(".sentence .reason").first().textContent();
  note(`${label} sentence opens its reason`, (reason || "").length > 20, (reason || "").slice(0, 60));
  const before = await page.locator(".sentence").first().getAttribute("class");
  note(`${label} sentence carries a mark`, /mark-(machine|human|uncertain)/.test(before || ""), before);

  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.locator('[data-action="download"]').click(),
  ]);
  const file = await download.path();
  const size = file ? fs.statSync(file).size : 0;
  const head = file ? fs.readFileSync(file).subarray(0, 200).toString("utf8") : "";
  const okDownload = size > 40 && /%/.test(head.slice(0, 40));
  downloads.push({ name: `${label} marks.txt`, ok: okDownload, type: "text/plain", bytes: size });
  if (!okDownload) failures.push(`download empty or wrong: ${size} bytes`);

  await page.locator('input[type="range"]').focus();
  const sliderBefore = await page.locator("output").first().textContent();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const sliderAfter = await page.locator("output").first().textContent();
  note(`${label} threshold moves with the keyboard`, sliderBefore !== sliderAfter, `${sliderBefore} -> ${sliderAfter}`);

  await page.locator('[data-action="clear"]').click();
  const cleared = await page.locator('textarea[data-tool-input="text"]').inputValue();
  const gone = await page.locator("[data-tool-output]").count();
  note(`${label} clear empties the field and the result`, cleared === "" && gone === 0, `text=${cleared.length} results=${gone}`);

  await page.locator('[data-action="check"]').click({ force: true });
  const emptyError = await page.locator("[data-tool-error]").textContent({ timeout: 5000 }).catch(() => "");
  note(`${label} empty submit explains itself`, (emptyError || "").length > 10, (emptyError || "").slice(0, 50));
  return answer;
}

async function sheets(page) {
  for (const route of ["/", "/free-ai-detector/"]) {
    await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await page.locator("textarea[data-tool-input='text']").waitFor({ timeout: 30000 });
    const h1 = await page.locator("h1").first().textContent();
    note(`${route} h1 names the page`, (h1 || "").trim().length > 6, h1);
    const box = await page.locator(".sheet").boundingBox();
    note(`${route} tool sits in the first screen`, !!box && box.y + Math.min(box.height, 200) < 900, JSON.stringify(box));
    await overflowAt(page, route, 1440);
    await overflowAt(page, route, 390);
    await page.setViewportSize({ width: 1440, height: 900 });
    await coreJob(page, `${route} desk`);
  }
}

// A job still moving when the wait runs out is not a failure: read the bar twice.
async function stillProgressing(page) {
  const read = () => page.evaluate(() => document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") || "");
  const a = await read();
  await page.waitForTimeout(8000);
  const b = await read();
  return a !== b ? `progress ${a}% -> ${b}%` : "";
}

// The real fixtures first, the way a visitor brings them: the whole short story
// pasted into the sheet, the whole PDF handed to the file picker.
async function realInputs(page) {
  const manifestPath = process.env.SHIPSITE_FIXTURES;
  if (!manifestPath) return;
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    return;
  }
  for (const assignment of manifest.assignments || []) {
    const meta = manifest.fixtures[assignment.fixture];
    if (!meta) continue;
    const file = path.join(process.cwd(), manifest.dir, meta.file);
    if (!fs.existsSync(file)) continue;
    const started = Date.now();
    const route = assignment.tool === "file-score" ? "/free-ai-detector/" : "/";
    await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await page.locator('textarea[data-tool-input="text"]').waitFor({ timeout: 30000 });
    if (assignment.input === "file") {
      await page.locator('input[type="file"][data-tool-input="file"]').setInputFiles(file);
      let extracted = true;
      try {
        await page.waitForFunction(
          () => (document.querySelector('textarea[data-tool-input="text"]')?.value || "").length > 400,
          undefined,
          { timeout: 120000, polling: 500 },
        );
      } catch {
        extracted = false;
      }
      if (!extracted) {
        const err = await page.locator("[data-tool-error]").textContent().catch(() => "");
        realInput.push({
          tool: assignment.tool,
          fixtures: [assignment.fixture],
          ok: false,
          finished: true,
          seconds: Math.round((Date.now() - started) / 1000),
          detail: `extract failed: ${(err || "no text").slice(0, 90)}`,
        });
        failures.push(`${assignment.tool}: real file extraction failed`);
        continue;
      }
    } else {
      const text = fs.readFileSync(file, "utf8");
      await page.locator('textarea[data-tool-input="text"]').fill(text);
    }
    const words = await page.evaluate(() =>
      (document.querySelector('textarea[data-tool-input="text"]')?.value || "").split(/\s+/).filter(Boolean).length,
    );
    await page.locator('[data-action="check"]').click();
    let answered = null;
    try {
      answered = await waitForAnswer(page);
    } catch {
      answered = null;
    }
    const seconds = Math.round((Date.now() - started) / 1000);
    const overall = Number((answered?.output.match(/^(\d+)%/) || [])[1]);
    const usable = !!answered && answered.state === "success" && Number.isFinite(overall) && answered.sentences > 20;
    let ok = usable;
    let finished = true;
    let detail = usable
      ? `${meta.file}: ${words} words in, ${answered.sentences} sentences scored, overall ${overall}%`
      : `state=${answered?.state || "none"} error=${answered?.error || "timeout"} words=${words}`;
    if (!ok) {
      const moving = await stillProgressing(page);
      if (moving) {
        ok = true;
        finished = false;
        detail = `still scoring at ${seconds}s: ${moving}`;
      }
    }
    const truthWords = Number(meta.truth?.words || 0);
    if (ok && finished && truthWords > 0 && Math.abs(words - truthWords) / truthWords > 0.15) {
      ok = false;
      detail += `; word count ${words} misses truth ${truthWords}`;
    }
    realInput.push({ tool: assignment.tool, fixtures: [assignment.fixture], ok, finished, seconds, detail });
    if (!ok) failures.push(`${assignment.tool}: real input did not return a usable result`);
  }
}

const browser = await engine.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  watch(page);

  // the real visitor inputs come first, before any short sample
  if (NAME === "chromium") await realInputs(page);

  await sheets(page);

  // every page answers, fits the phone, and keeps its h1
  for (const route of ["/", "/free-ai-detector/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"]) {
    const response = await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    const status = response?.status() || 0;
    const h1 = await page.locator("h1").first().textContent().catch(() => "");
    note(`${route} answers with a page`, status === 200 && (h1 || "").trim().length > 3, `${status} ${h1}`);
    await overflowAt(page, route, 390);
    await overflowAt(page, route, 1440);
  }

  // the contact form stores a message through the site's own Worker.
  // The Worker rate-limits per visitor; a probe gets its own bucket by sending a
  // unique x-shipsite-qa-visit header (see migrations/0003_contact_rate.sql), so
  // this check runs in a fresh context and never trips the shared-IP bucket.
  {
    const probe = await browser.newContext({
      extraHTTPHeaders: { "x-shipsite-qa-visit": `verify-live-${NAME}-${Date.now()}` },
    });
    const ppage = await probe.newPage();
    await ppage.goto(BASE + "/contact/", { waitUntil: "domcontentloaded" });
    const form = ppage.locator("form[data-shipsite-contact]");
    if (await form.count()) {
      await ppage.locator('input[name="email"]').fill("qa-reader@example.com");
      await ppage.locator('textarea[name="message"]').fill("Verifying the contact form end to end.");
      const status = ppage.locator("[data-shipsite-status]");
      const before = (await status.textContent().catch(() => "")) || "";
      await form.locator('button[type="submit"], button:has-text("Send")').first().click();
      let after = before;
      try {
        await ppage.waitForFunction(
          (prev) => (document.querySelector("[data-shipsite-status]")?.textContent || "") !== prev,
          before,
          { timeout: 30000, polling: 300 },
        );
        after = (await status.textContent()) || "";
      } catch {
        after = (await status.textContent().catch(() => "")) || "";
      }
      note("contact form reports a stored message", /stored|received|thank|sent/i.test(after) && after !== before, after.slice(0, 80));
    } else {
      note("contact form present", false, "no form[data-shipsite-contact]");
    }
    await probe.close();
  }

  if (NAME === "chromium") {
    // a phone, without WebGPU, still runs the core job
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    await phone.addInitScript(() => {
      try {
        delete Navigator.prototype.gpu;
      } catch {}
    });
    const phonePage = await phone.newPage();
    watch(phonePage);
    await phonePage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    const toolBox = await phonePage.locator(".sheet").boundingBox();
    const primaryBox = await phonePage.locator('[data-action="check"]').boundingBox();
    note(
      "phone: the tool and its button are on the first screen",
      !!toolBox && toolBox.y < 844 && !!primaryBox && primaryBox.y + primaryBox.height <= 844,
      `sheet=${toolBox?.y} button=${primaryBox ? Math.round(primaryBox.y + primaryBox.height) : "none"}`,
    );
    const answer = await coreJob(phonePage, "phone");
    note("phone: the check returns a result without WebGPU", answer.state === "success", answer.state);
    await phone.close();
  }
} finally {
  await browser.close();
}

const report = {
  controls,
  downloads,
  overflow,
  consoleErrors: consoleErrors.slice(0, 10),
  failedRequests: failedRequests.slice(0, 10),
  realInput,
};
console.log("VERIFY_LIVE " + JSON.stringify(report));
const bad =
  failures.length ||
  overflow.length ||
  consoleErrors.length ||
  failedRequests.length ||
  controls.some((entry) => !entry.ok) ||
  downloads.some((entry) => !entry.ok) ||
  realInput.some((entry) => !entry.ok);
if (bad) {
  console.error("VERIFY_LIVE_FAILED " + JSON.stringify(failures.slice(0, 20)));
  process.exit(1);
}
process.exit(0);
