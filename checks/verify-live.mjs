// The site's own functional gate. It drives the detector on a real story-length
// text, re-runs the core job on a phone without WebGPU, submits the contact form,
// and checks every page for overflow, console errors and failed same-origin requests.
import fs from "node:fs";
import path from "node:path";
import { chromium, webkit } from "playwright";

const BASE = process.env.SHIPSITE_URL;
const BROWSER_NAME = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
const engine = BROWSER_NAME === "webkit" ? webkit : chromium;

if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(1);
}

const PAGES = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

function fixtureText() {
  const raw = process.env.SHIPSITE_FIXTURES;
  if (!raw) return null;
  // SHIPSITE_FIXTURES holds the manifest JSON, or the path of the file that holds it.
  let manifest = null;
  try {
    manifest = JSON.parse(raw.trim().startsWith("{") ? raw : fs.readFileSync(raw.trim(), "utf8"));
  } catch (error) {
    console.error("fixtures: " + (error && error.message));
    return null;
  }
  try {
    const assignment = (manifest.assignments || []).find((a) => a.tool === "browser-ai-detector");
    if (!assignment) return null;
    const meta = (manifest.fixtures || {})[assignment.fixture] || {};
    const file = meta.file || assignment.fixture;
    const full = path.join(process.cwd(), manifest.dir, file);
    if (!fs.existsSync(full)) return null;
    return fs.readFileSync(full, "utf8");
  } catch (error) {
    console.error("fixtures: " + (error && error.message));
    return null;
  }
}

const controls = [];
const record = (name, ok, detail) => controls.push({ name, ok, detail: String(detail).slice(0, 160) });
const overflow = [];
const consoleErrors = [];
const failedRequests = [];

function watch(page) {
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/report-only|Report Only|Content-Security-Policy/i.test(text)) return;
    consoleErrors.push(text.slice(0, 300));
  });
  page.on("requestfailed", (request) => {
    const failure = request.failure();
    if (!request.url().startsWith(BASE)) return;
    if (/ERR_ABORTED/.test((failure && failure.errorText) || "") && /runtime\//.test(request.url())) return;
    failedRequests.push(request.url() + " " + ((failure && failure.errorText) || "failed"));
  });
  page.on("response", (response) => {
    if (!response.url().startsWith(BASE)) return;
    if (response.status() >= 400) failedRequests.push(response.url() + " " + response.status());
  });
}

async function measureOverflow(page, label) {
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  if (width.scroll > width.viewport + 1) {
    overflow.push(`${label}: scrollWidth ${width.scroll} > ${width.viewport}`);
  }
}

async function runDetector(page, text, budgetMs) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const field = page.locator('[data-tool-input="source"]');
  await field.waitFor({ state: "visible", timeout: 20000 });
  if (text) {
    await field.fill(text);
  } else {
    // No fixture: run the page's own example, so the job is still a real one.
    await page.locator("[data-shipsite-example]").first().click();
  }
  const start = Date.now();
  await page.click('[data-action="run"]');
  await page
    .locator("[data-tool-result], [data-tool-error]")
    .first()
    .waitFor({ state: "visible", timeout: budgetMs });
  const seconds = Math.round((Date.now() - start) / 1000);
  const state = await page.getAttribute(".sheet", "data-state");
  const sentences = await page.locator("[data-sentence]").count();
  const overall = await page.locator(".verdict").first().textContent().catch(() => null);
  const errorText = await page.locator("[data-tool-error]").first().textContent().catch(() => null);
  return { state, sentences, overall: (overall || "").trim(), errorText: (errorText || "").trim(), seconds };
}

async function main() {
  const text = fixtureText();
  const browser = await engine.launch({
    args: BROWSER_NAME === "chromium" ? ["--enable-unsafe-webgpu"] : [],
  });

  // 1. Every page answers, has one h1, and never overflows its viewport.
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktop.newPage();
  watch(page);
  let pagesOk = true;
  for (const route of PAGES) {
    const response = await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    const status = response ? response.status() : 0;
    const heading = (await page.locator("h1").first().textContent().catch(() => "")) || "";
    const body = (await page.locator("body").innerText().catch(() => "")).length;
    if (status !== 200 || !heading.trim() || body < 200) {
      pagesOk = false;
      record(`page ${route}`, false, `status ${status}, h1 "${heading.trim().slice(0, 60)}", ${body} chars`);
    }
    await measureOverflow(page, `${route} 1440`);
  }
  record("pages 200 + h1", pagesOk, `${PAGES.length} routes`);

  // 2. The detector on a full-size text, at desktop width. The story-length file runs in
  // Chromium; WebKit runs the same core job on a 320-word cut to stay inside the time.
  let real = null;
  const sampleText = (text || "").split(/\s+/).slice(0, 320).join(" ");
  const fullRun = Boolean(text) && BROWSER_NAME === "chromium";
  const probeText = fullRun ? text : sampleText;
  if (probeText) {
    const run = await runDetector(page, probeText, 8 * 60 * 1000);
    real = run;
    const flagged = await page.locator(".s--flag").count().catch(() => 0);
    const scoreTexts = await page.locator(".s-score").allTextContents();
    const withFigures = scoreTexts.filter((s) => /\d/.test(s)).length;
    const least = fullRun ? 20 : 5;
    record(
      fullRun ? "detector real text" : "detector sample text (webkit)",
      run.state === "success" && run.sentences >= least && withFigures >= run.sentences * 0.9,
      `${run.seconds}s, ${run.sentences} sentences, ${flagged} flagged, ${withFigures} scores, "${run.overall.slice(0, 60)}" ${run.errorText}`
    );
  } else {
    record("detector real text", false, "no fixture text available");
  }

  // 3. The threshold control changes which sentences are flagged, by keyboard: the
  // highest threshold flags fewer sentences than the lowest, and the lowest flags most.
  // A fresh load, hydrated before it is driven: the example must actually land in the field,
  // so the run below is the page's own sample and not a press that arrived before React did.
  const freshRun = await runDetector(page, "", 4 * 60 * 1000);
  if (!real) real = freshRun;
  const threshold = page.locator('[data-tool-input="threshold"]');
  if (await threshold.count()) {
    // The threshold is a controlled number field: type the value like a visitor, and if the
    // field has not taken it (a keystroke lost to a re-render), type it a second time.
    const setThreshold = async (value) => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await threshold.focus();
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type(String(value));
        await page.waitForTimeout(400);
        const read = await threshold.inputValue();
        const applied = await page.evaluate(
          () => (document.querySelector(".verdict-tally")?.textContent || "").match(/over the (\d+)%/)?.[1] || ""
        );
        if (Number(read) === value && Number(applied) === value) return { value: read, applied };
      }
      return { value: await threshold.inputValue(), applied: "" };
    };
    const high = await setThreshold(95);
    const atMax = await page.locator(".s--flag").count();
    const low = await setThreshold(5);
    const atMin = await page.locator(".s--flag").count();
    const scoredHere = await page.locator("[data-sentence]").count();
    record(
      "threshold control",
      Number(high.value) === 95 &&
        Number(low.value) === 5 &&
        Number(high.applied) === 95 &&
        Number(low.applied) === 5 &&
        atMin > atMax &&
        atMin > 0 &&
        atMin >= scoredHere - 2,
      `flagged ${atMax} at ${high.value} (result says ${high.applied || "?"}) -> ${atMin} at ${low.value} (result says ${low.applied || "?"}), ${scoredHere} sentences scored on this page`
    );
  } else {
    record("threshold control", false, "no threshold input");
  }

  // 4. The whole loop stays on the first screen at 1440x900.
  const box = await page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
    };
    return {
      height: window.innerHeight,
      sheet: rect(".sheet"),
      input: rect('[data-tool-input="source"]'),
      start: rect('[data-action="run"]'),
      result: rect("[data-tool-result]"),
    };
  });
  const firstScreen =
    box.input && box.start && box.input.bottom <= box.height && box.start.bottom <= box.height;
  record("first screen holds the loop", Boolean(firstScreen), JSON.stringify(box));

  // 5. The contact form stores a message.
  await page.goto(BASE + "/contact/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const form = page.locator("form[data-shipsite-contact]");
  if (await form.count()) {
    await page.fill('form[data-shipsite-contact] input[name="email"]', "visitor@example.com");
    await page.fill('form[data-shipsite-contact] textarea[name="message"]', "verify-live: is a 40% sentence score strong evidence?");
    await page.click("form[data-shipsite-contact] button[type='submit']");
    const status = page.locator("[data-shipsite-status]");
    await status.waitFor({ state: "visible", timeout: 15000 });
    let line = "";
    // Wait for the answer the store gives, not for the "sending" line shown while the POST is in flight.
    for (let i = 0; i < 60; i += 1) {
      line = ((await status.textContent()) || "").trim();
      if (line.length > 0 && !/sending|\.\.\.|…/i.test(line)) break;
      await page.waitForTimeout(250);
    }
    const ok = /stored|sent|thank|arrived|received|reach/i.test(line) && !/could not|failed|error|try again/i.test(line);
    record("contact form", ok, line || "empty status line");
  } else {
    record("contact form", false, "no form[data-shipsite-contact]");
  }

  // 6. Every internal link and nav target on every page answers.
  const links = new Set();
  for (const route of PAGES) {
    await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
    const hrefs = await page.locator("a[href^='/']").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    for (const href of hrefs) if (href && !href.startsWith("/api/")) links.add(href.split("#")[0]);
  }
  let broken = 0;
  for (const href of links) {
    if (!href) continue;
    const response = await page.request.get(BASE + href);
    if (response.status() >= 400) {
      broken += 1;
      record(`link ${href}`, false, String(response.status()));
    }
  }
  record("internal links", broken === 0, `${links.size} links, ${broken} broken`);
  await measureOverflow(page, "/contact/ 1440");

  // 7. Phone width: the tool comes first and the core job still runs without WebGPU.
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: BROWSER_NAME === "chromium",
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await phone.addInitScript(() => {
    try {
      delete Navigator.prototype.gpu;
    } catch (error) {
      /* already absent */
    }
  });
  const phonePage = await phone.newPage();
  watch(phonePage);
  await phonePage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const phoneFold = await phonePage.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
    };
    return { height: window.innerHeight, input: rect('[data-tool-input="source"]'), start: rect('[data-action="run"]') };
  });
  record(
    "phone first screen",
    Boolean(phoneFold.input && phoneFold.start && phoneFold.input.bottom <= phoneFold.height && phoneFold.start.bottom <= phoneFold.height),
    JSON.stringify(phoneFold)
  );
  for (const route of PAGES) {
    await phonePage.goto(BASE + route, { waitUntil: "domcontentloaded" });
    await measureOverflow(phonePage, `${route} 390`);
  }
  const sample = (text || "").split(/\s+/).slice(0, 320).join(" ");
  const mobileRun = await runDetector(phonePage, sample, 8 * 60 * 1000);
  record(
    "phone detector (no WebGPU)",
    mobileRun.state === "success" && mobileRun.sentences > 5,
    `${mobileRun.seconds}s, ${mobileRun.sentences} sentences ${mobileRun.errorText || mobileRun.overall.slice(0, 60)}`
  );

  // 8. The phone menu opens and reaches every page.
  await phonePage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const menu = phonePage.locator("button[aria-controls], .ss-menu-button, [data-menu-button]").first();
  let menuOk = true;
  let menuDetail = "no menu button";
  if (await menu.count()) {
    await menu.click();
    await phonePage.waitForTimeout(300);
    const visible = await phonePage
      .locator('a[href="/pricing/"]')
      .first()
      .isVisible()
      .catch(() => false);
    menuOk = visible;
    menuDetail = visible ? "pricing link visible in the drawer" : "drawer opened without links";
  }
  record("phone menu", menuOk, menuDetail);

  await browser.close();

  const failed = controls.filter((c) => !c.ok);
  const line = {
    controls,
    overflow,
    consoleErrors: [...new Set(consoleErrors)].slice(0, 10),
    failedRequests: [...new Set(failedRequests)].slice(0, 10),
    realInput: text
      ? [
          {
            tool: "browser-ai-detector",
            fixtures: ["text-gift-of-the-magi"],
            ok: Boolean(real && real.state === "success" && real.sentences > 20),
            finished: Boolean(real && real.state !== "working"),
            seconds: real ? real.seconds : 0,
            detail: real ? `${real.sentences} sentences, "${real.overall.slice(0, 80)}"` : "not run",
          },
        ]
      : [],
  };
  console.log("VERIFY_LIVE " + JSON.stringify(line));
  if (failed.length || overflow.length || consoleErrors.length || failedRequests.length) {
    for (const item of failed) console.error(`FAIL ${item.name}: ${item.detail}`);
    process.exit(1);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
