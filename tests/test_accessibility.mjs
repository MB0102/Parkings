import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const port = 9831 + Math.floor(Math.random() * 400);
const baseURL = `http://127.0.0.1:${port}`;
const server = spawn("python3", ["scripts/serve.py", "--port", String(port)], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
});

let browser;
const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
  console.log(`${condition ? "PASS" : "FAIL"} ${message}`);
};

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      if ((await fetch(baseURL)).ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Accessibility test server did not start");
}

async function openDetails(page) {
  await page.locator("details").evaluateAll((items) => items.forEach((item) => { item.open = true; }));
}

async function auditAccessibleNames(page, label) {
  const count = await page.locator("a, button, input, summary").evaluateAll((elements) => {
    for (const element of document.querySelectorAll("[data-a11y-probe]")) element.removeAttribute("data-a11y-probe");
    let id = 0;
    for (const element of elements) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const rendered = typeof element.checkVisibility === "function"
        ? element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        : style.display !== "none" && style.visibility !== "hidden";
      if (!rendered || rect.width < 2 || rect.height < 2) continue;
      element.dataset.a11yProbe = String(++id);
    }
    return id;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("Accessibility.enable");
  const { root: documentNode } = await cdp.send("DOM.getDocument");
  const unnamed = [];
  for (let id = 1; id <= count; id += 1) {
    const selector = `[data-a11y-probe="${id}"]`;
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: documentNode.nodeId, selector });
    if (!nodeId) {
      unnamed.push(`${selector}: node absent`);
      continue;
    }
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const node = nodes[0];
    const name = node?.name?.value?.trim();
    if (!node || node.ignored || !name) {
      const html = await page.locator(selector).evaluate((element) => element.outerHTML.slice(0, 160));
      unnamed.push(`${selector}: ${html}`);
    }
  }
  await cdp.detach();
  await page.locator("[data-a11y-probe]").evaluateAll((elements) => elements.forEach((element) => element.removeAttribute("data-a11y-probe")));
  check(unnamed.length === 0, `${label}: ${count} visible controls have non-empty Chromium AX names${unnamed.length ? ` — ${unnamed.join("; ")}` : ""}`);
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const context = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 375, height: 844 } });
  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await auditAccessibleNames(page, "default state");
  await openDetails(page);
  await auditAccessibleNames(page, "details state");

  await page.getByLabel("Date d’arrivée").fill("2026-12-22");
  await page.getByLabel("Heure d’arrivée").fill("10:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  await auditAccessibleNames(page, "result state");
  await page.getByLabel("Date d’arrivée").fill("");
  await page.getByLabel("Heure d’arrivée").fill("");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  await auditAccessibleNames(page, "error state");

  const degradedContext = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 375, height: 844 } });
  const degradedPage = await degradedContext.newPage();
  await degradedPage.route("**/data/holidays.json", (route) => route.fulfill({ status: 503, body: "unavailable" }));
  await degradedPage.goto(baseURL, { waitUntil: "networkidle" });
  await degradedPage.getByLabel("Date d’arrivée").fill("2027-08-06");
  await degradedPage.getByLabel("Heure d’arrivée").fill("10:00");
  await degradedPage.getByRole("button", { name: "Vérifier les règles" }).click();
  await auditAccessibleNames(degradedPage, "unavailable-calendar result state");
  await degradedPage.getByLabel("Date d’arrivée").fill("");
  await degradedPage.getByRole("button", { name: "Vérifier les règles" }).click();
  await auditAccessibleNames(degradedPage, "unavailable-calendar validation state");
  await degradedContext.close();

  const keyboardPage = await context.newPage();
  await keyboardPage.goto(baseURL, { waitUntil: "networkidle" });
  await openDetails(keyboardPage);
  const expected = await keyboardPage.locator("a, button, input, summary").evaluateAll((elements) => {
    let id = 0;
    const expectedIds = [];
    for (const element of elements) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const rendered = typeof element.checkVisibility === "function"
        ? element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        : style.display !== "none" && style.visibility !== "hidden";
      if (!rendered || rect.width < 2 || rect.height < 2) continue;
      const value = String(++id);
      element.dataset.keyboardProbe = value;
      expectedIds.push(value);
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
    return expectedIds;
  });
  const reached = new Set();
  for (let iteration = 0; iteration < expected.length * 4 + 20 && expected.some((id) => !reached.has(id)); iteration += 1) {
    await keyboardPage.keyboard.press("Tab");
    const current = await keyboardPage.evaluate(() => document.activeElement?.dataset?.keyboardProbe || null);
    if (current) reached.add(current);
  }
  const missing = expected.filter((id) => !reached.has(id));
  check(missing.length === 0, `Keyboard traversal reaches all ${expected.length} visible controls with details open${missing.length ? ` — missing ${missing.join(", ")}` : ""}`);

  const dateInput = keyboardPage.getByLabel("Date d’arrivée");
  await dateInput.fill("2026-12-22");
  await dateInput.focus();
  await keyboardPage.keyboard.press("ArrowUp");
  const dateChanged = await dateInput.inputValue();
  await keyboardPage.keyboard.press("ArrowDown");
  check(dateChanged !== "2026-12-22" && await dateInput.inputValue() === "2026-12-22", "Native date input changes and restores its value by keyboard");
  const timeInput = keyboardPage.getByLabel("Heure d’arrivée");
  await timeInput.fill("10:00");
  await timeInput.focus();
  await keyboardPage.keyboard.press("ArrowUp");
  const hourChanged = await timeInput.inputValue();
  await keyboardPage.keyboard.press("ArrowDown");
  await keyboardPage.keyboard.press("ArrowRight");
  await keyboardPage.keyboard.press("ArrowUp");
  check(hourChanged === "11:00" && await timeInput.inputValue() === "10:01", "Native time input operates hour and minute segments by keyboard");

  const summary = keyboardPage.locator(".option-item summary").first();
  await summary.focus();
  const details = keyboardPage.locator(".option-item details").first();
  await details.evaluate((element) => { element.open = false; });
  await keyboardPage.keyboard.press("Enter");
  const openedByEnter = await details.evaluate((element) => element.open);
  await keyboardPage.keyboard.press("Space");
  const closedBySpace = await details.evaluate((element) => !element.open);
  check(openedByEnter && closedBySpace, "Option details toggle with Enter and Space");

  await keyboardPage.emulateMedia({ reducedMotion: "no-preference" });
  const beforeMotionChange = await keyboardPage.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  await keyboardPage.emulateMedia({ reducedMotion: "reduce" });
  const afterMotionChange = await keyboardPage.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  check(beforeMotionChange === "smooth" && afterMotionChange === "auto", "Dynamic reduced-motion change updates computed scrolling behavior");

  const nojs = await browser.newContext({ javaScriptEnabled: false, locale: "fr-FR", viewport: { width: 375, height: 844 } });
  const nojsPage = await nojs.newPage();
  await nojsPage.goto(baseURL);
  for (const item of await nojsPage.locator("details").all()) await item.locator("summary").click();
  await auditAccessibleNames(nojsPage, "no-JS details state");
  await nojs.close();
  await context.close();
} catch (error) {
  failures.push(error.stack || String(error));
  console.error(error);
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}

if (failures.length) {
  console.error(`\n${failures.length} accessibility failure(s):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nAll computed-name and keyboard accessibility checks passed.");
