import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const port = 8931 + Math.floor(Math.random() * 500);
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
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Local test server did not start");
}

async function accessibilityScan(page, label) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const serious = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact));
  check(serious.length === 0, `${label}: no serious/critical axe violations${serious.length ? ` (${serious.map((v) => v.id).join(", ")})` : ""}`);
}

try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris" });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  await page.goto(baseURL, { waitUntil: "networkidle" });

  check(await page.locator("h1").count() === 1, "Exactly one H1");
  check(await page.locator("[data-option-id]").count() === 5, "Five sourced options are rendered");
  check(await page.locator("[data-option-id='parking-sceaux'][data-category='paid-fallback']").count() === 1, "Sceaux is explicitly a paid fallback");
  check(await page.locator("[data-option-id='rue-vergennes']").count() === 0, "Contradictory Vergennes street-wide option is absent");
  check((await page.locator("body").innerText()).toLowerCase().includes("disponibilité"), "Availability caveat is visible");
  check(await page.locator("a[data-route]").count() === 5, "Every option has a route action");
  const firstRoute = await page.locator("a[data-route]").first().getAttribute("href");
  check(firstRoute.includes("48.796263") && firstRoute.includes("2.134195"), "Route uses documented coordinates");

  await page.getByLabel("Date d’arrivée").fill("2026-12-22");
  await page.getByLabel("Heure d’arrivée").fill("10:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("Normalement payant"), "Weekday paid result");
  await page.getByLabel("Heure d’arrivée").fill("13:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("Normalement non payant"), "Lunch-break normally-free result");
  await page.getByLabel("Date d’arrivée").fill("2026-12-20");
  await page.getByLabel("Heure d’arrivée").fill("10:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("Vérification nécessaire"), "Sunday exception-review result");
  await page.getByLabel("Date d’arrivée").fill("2027-08-03");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("août"), "August warning result");

  await page.getByLabel("Date d’arrivée").fill("");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check(await page.locator("#form-error").isVisible(), "Invalid input displays an error summary");
  check((await page.locator("#form-error").innerText()).includes("date"), "Error names the invalid field and recovery");
  check(await page.evaluate(() => document.activeElement?.id === "form-error" || document.activeElement?.closest("#form-error") !== null), "Error receives keyboard focus");
  await accessibilityScan(page, "error state");

  await page.getByLabel("Date d’arrivée").fill("2026-12-22");
  await page.getByLabel("Heure d’arrivée").fill("09:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).focus();
  await page.keyboard.press("Enter");
  check((await page.locator("#rule-result").innerText()).includes("Normalement payant"), "Form submits by keyboard");
  await accessibilityScan(page, "result state");

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseURL, { waitUntil: "networkidle" });
    const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
    check(dimensions.scroll <= dimensions.inner, `No horizontal overflow at ${width}px (${dimensions.scroll}/${dimensions.inner})`);
    if (width === 375) {
      const smallTargets = await page.locator("a, button, input").evaluateAll((elements) => elements.filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && (rect.width < 44 || rect.height < 44);
      }).map((element) => {
        const rect = element.getBoundingClientRect();
        return `${element.textContent?.trim() || element.id} (${Math.round(rect.width)}×${Math.round(rect.height)})`;
      }));
      check(smallTargets.length === 0, `Interactive targets meet 44px minimum at 375px${smallTargets.length ? `: ${smallTargets.join(", ")}` : ""}`);
    }
    await page.screenshot({ path: new URL(`../test-results/page-${width}.png`, import.meta.url).pathname, fullPage: true });
  }

  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  check(await page.evaluate(() => document.activeElement?.classList.contains("skip-link")), "First Tab reaches skip link");
  const focusStyle = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return { width: style.outlineWidth, style: style.outlineStyle };
  });
  check(parseFloat(focusStyle.width) >= 2 && focusStyle.style !== "none", "Keyboard focus is visibly outlined");

  const reduced = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 375, height: 844 } });
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(baseURL);
  const transition = await reducedPage.locator("#rule-result").evaluate((element) => getComputedStyle(element).transitionDuration);
  check(transition === "0s" || parseFloat(transition) <= 0.01, "Reduced-motion preference removes result transition");
  await reduced.close();

  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 844 } });
  const nojsPage = await nojs.newPage();
  await nojsPage.goto(baseURL);
  await nojsPage.locator(".source-list details").first().evaluate((element) => { element.open = true; });
  check(await nojsPage.locator("[data-option-id]").count() === 5, "Core options remain readable without JavaScript");
  check(await nojsPage.getByRole("link", { name: /Tarifs de stationnement/ }).count() >= 1, "Official source links remain without JavaScript");
  check(!(await nojsPage.locator("#rule-form").isVisible()), "Unavailable JS form is not presented as operational");
  await nojs.close();

  check(consoleErrors.length === 0, `No browser runtime errors${consoleErrors.length ? `: ${consoleErrors.join("; ")}` : ""}`);
  await context.close();
} catch (error) {
  failures.push(error.stack || String(error));
  console.error(error);
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}

if (failures.length) {
  console.error(`\n${failures.length} browser acceptance failure(s):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nAll browser acceptance checks passed.");
