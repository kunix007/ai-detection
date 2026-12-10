import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const url = process.env.SHIPSITE_URL;
const browserName = process.env.SHIPSITE_BROWSER || "chromium";
if (!url) {
  console.error("SHIPSITE_URL missing");
  process.exit(1);
}

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
const realInput = [];

function note(name, ok, detail) {
  controls.push({ name, ok, detail });
}

async function openPage(browser, path, viewport) {
  const context = await browser.newContext({ viewport, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const t = msg.text();
    if (t.includes("[Report Only]") || t.includes("report-only mode")) return;
    consoleErrors.push(t.slice(0, 180));
  });
  page.on("requestfailed", (req) => {
    const u = req.url();
    const err = req.failure()?.errorText || "fail";
    if (err.includes("ERR_ABORTED")) return;
    if (u.startsWith(url)) failedRequests.push(`${err} ${u}`.slice(0, 180));
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && res.url().startsWith(url)) failedRequests.push(`${res.status()} ${res.url()}`.slice(0, 180));
  });
  await page.goto(url.replace(/\/$/, "") + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  return { context, page };
}

async function driveTool(page, label) {
  const sample = page.locator("[data-shipsite-example]");
  await sample.scrollIntoViewIfNeeded();
  await sample.click({ force: true });
  const text = await page.locator("[data-tool-input=text]").inputValue();
  note(`${label}:sample`, text.length > 40, `chars ${text.length}`);
  const start = page.locator("[data-jtbd-action=check]");
  const before = await start.innerText();
  note(`${label}:ready-label`, /Check this draft/.test(before), before.slice(0, 60));
  await start.click();
  await page.locator("[data-tool-output]").waitFor({ timeout: 30000 });
  const overall = await page.locator(".overall-num").innerText();
  note(`${label}:result`, /%/.test(overall), overall);
  const slider = page.locator("input[type=range]");
  const beforeFlag = await page.locator(".is-flagged").count();
  await slider.fill("90");
  await page.waitForTimeout(200);
  const afterFlag = await page.locator(".is-flagged").count();
  const out = await page.locator(".threshold output").innerText();
  note(`${label}:threshold`, out.includes("90") && afterFlag <= beforeFlag, `${beforeFlag}->${afterFlag} ${out}`);
  await page.getByRole("button", { name: "Clear" }).click();
  const cleared = await page.locator("[data-tool-input=text]").inputValue();
  note(`${label}:clear`, cleared === "" && (await page.locator("[data-tool-output]").count()) === 0, `len ${cleared.length}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  const vw = page.viewportSize().width;
  if (sw > vw + 1) overflow.push({ path: page.url(), scrollWidth: sw, viewport: vw });
}

async function realFile(page) {
  const manifestPath = process.env.SHIPSITE_FIXTURES;
  if (!manifestPath) {
    realInput.push({ tool: "draft-check", fixtures: [], ok: false, finished: false, seconds: 0, detail: "no fixture manifest" });
    return;
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const fixtures = manifest.fixtures || {};
  const pdf = Object.values(fixtures).find((f) => f.file && f.file.includes("nist"));
  const txt = Object.values(fixtures).find((f) => f.file && f.file.includes("gift"));
  const started = Date.now();
  if (pdf) {
    await page.setInputFiles("[data-tool-input=file]", join(process.cwd(), manifest.dir, pdf.file));
    await page.locator("[data-tool-input=text]").waitFor({ timeout: 120000 });
    await page.waitForFunction(() => document.querySelector("[data-tool-input=text]")?.value?.length > 200, null, { timeout: 180000 });
  }
  if (txt) {
    const body = readFileSync(join(process.cwd(), manifest.dir, txt.file), "utf8");
    await page.locator("[data-tool-input=text]").fill(body.slice(0, 12000));
  }
  await page.locator("[data-jtbd-action=check]").click();
  await page.locator("[data-tool-output]").waitFor({ timeout: 120000 });
  const overall = await page.locator(".overall-num").innerText();
  const seconds = Math.round((Date.now() - started) / 1000);
  const ok = /%/.test(overall);
  realInput.push({
    tool: "draft-check",
    fixtures: [pdf?.file, txt?.file].filter(Boolean),
    ok,
    finished: true,
    seconds,
    detail: `overall ${overall}`,
  });
}

const browserType = browserName === "webkit" ? webkit : chromium;
const browser = await browserType.launch();
try {
  const desk = await openPage(browser, "/", { width: 1440, height: 900 });
  await desk.page.getByRole("button", { name: "Clear" }).click().catch(() => {});
  const bottoms = await desk.page.evaluate(() => {
    const ids = ["[data-tool-input=text]", "[data-jtbd-action=check]"];
    return ids.map((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { sel, missing: true };
      const r = el.getBoundingClientRect();
      return { sel, bottom: Math.round(r.bottom), vh: window.innerHeight };
    });
  });
  note("first-screen", bottoms.every((b) => !b.missing && b.bottom <= b.vh + 2), JSON.stringify(bottoms).slice(0, 160));
  await driveTool(desk.page, "home");
  if (browserName === "chromium") await realFile(desk.page);
  await desk.context.close();

  const phone = await openPage(browser, "/", { width: 390, height: 844, isMobile: true, hasTouch: true });
  if (browserName === "chromium") {
    await phone.page.addInitScript(() => { delete Navigator.prototype.gpu; });
  }
  await phone.page.locator("[data-shipsite-example]").click({ force: true });
  await phone.page.locator("[data-jtbd-action=check]").click();
  await phone.page.locator("[data-tool-output]").waitFor({ timeout: 30000 });
  note("phone-result", /%/.test(await phone.page.locator(".overall-num").innerText()), "phone");
  const sw = await phone.page.evaluate(() => document.documentElement.scrollWidth);
  if (sw > 391) overflow.push({ path: "/", scrollWidth: sw, viewport: 390 });
  await phone.context.close();

  for (const path of ["/pricing/", "/contact/", "/privacy/"]) {
    const p = await openPage(browser, path, { width: 1280, height: 800 });
    const h1 = await p.page.locator("h1").first().innerText();
    note(`page${path}`, h1.length > 2, h1.slice(0, 40));
    if (path === "/contact/") {
      await p.page.locator("input[name=email]").fill("reader@example.com");
      await p.page.locator("textarea[name=message]").fill("Please confirm the free check keeps files on this device.");
      await p.page.locator("form[data-shipsite-contact] button[type=submit]").click();
      await p.page.locator("[data-shipsite-status]").waitFor({ timeout: 20000 });
      const status = await p.page.locator("[data-shipsite-status]").innerText();
      note("contact-status", status.length > 0, status.slice(0, 80));
    }
    const sw2 = await p.page.evaluate(() => document.documentElement.scrollWidth);
    if (sw2 > 1281) overflow.push({ path, scrollWidth: sw2, viewport: 1280 });
    await p.context.close();
  }
} finally {
  await browser.close();
}

const ok = controls.every((c) => c.ok) && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0 && realInput.every((r) => r.ok);
const line = { controls, overflow, consoleErrors, failedRequests };
if (browserName === "chromium") line.realInput = realInput;
console.log("VERIFY_LIVE " + JSON.stringify(line));
process.exit(ok ? 0 : 1);
