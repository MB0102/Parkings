import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const root = new URL("../", import.meta.url);
const port = 9431 + Math.floor(Math.random() * 400);
const baseURL = `http://127.0.0.1:${port}`;
const server = spawn("python3", ["scripts/serve.py", "--port", String(port)], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
});
let browser;
const report = { baseURL, viewports: {}, states: {}, failures: [] };

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      if ((await fetch(baseURL)).ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error("Audit server did not start");
}

function recordFailure(message) {
  report.failures.push(message);
  console.error(`FAIL ${message}`);
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  for (const width of [375, 768, 1024, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 375 ? 844 : 900 },
      locale: "fr-FR",
      timezoneId: "Europe/Paris",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.locator(".option-item details").evaluateAll((items) => items.forEach((item) => { item.open = true; }));
    await page.locator(".source-list details").evaluateAll((items) => items.forEach((item) => { item.open = true; }));
    const view = await page.evaluate(() => {
      const visible = (element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
      };
      const smallTargets = [...document.querySelectorAll("a, button, input, summary")]
        .filter(visible)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { name: element.textContent?.trim() || element.id, width: rect.width, height: rect.height };
        })
        .filter((target) => target.width < 44 || target.height < 44);
      const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((heading) => ({ level: Number(heading.tagName[1]), text: heading.textContent.trim() }));
      const clipped = [...document.querySelectorAll("body *")].filter((element) => {
        if (!visible(element) || element.classList.contains("sr-only") || element.closest(".sr-only") || element.children.length || ["SVG", "PATH", "CIRCLE", "RECT"].includes(element.tagName)) return false;
        return (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
          && ["hidden", "clip"].includes(getComputedStyle(element).overflowX);
      }).map((element) => element.textContent?.trim().slice(0, 100));
      const bands = [...document.querySelector(".time-band").children].map((element) => {
        const rect = element.getBoundingClientRect();
        return { text: element.innerText, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      });
      const bandOverlaps = [];
      for (let index = 1; index < bands.length; index += 1) {
        const previous = bands[index - 1];
        const current = bands[index];
        const horizontal = Math.abs(previous.top - current.top) < 1;
        if (horizontal ? current.left < previous.right - 1 : current.top < previous.bottom - 1) {
          bandOverlaps.push([previous.text, current.text]);
        }
      }
      const bandTextOverflow = [...document.querySelectorAll(".time-band span, .time-band strong")]
        .filter((element) => element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
        .map((element) => ({ text: element.textContent, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight }));
      const parseColor = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number);
      const luminance = (rgb) => {
        const values = rgb.map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
      };
      const contrast = (foreground, background) => {
        const first = luminance(parseColor(foreground));
        const second = luminance(parseColor(background));
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      };
      const contrastSamples = [".lede", ".checked", ".option-summary", ".option-meta", ".address", ".status-limited", ".status-conditional", ".primary-button", ".site-header nav a", ".site-footer"].map((selector) => {
        const element = document.querySelector(selector);
        const style = getComputedStyle(element);
        let parent = element;
        let background = "rgb(255, 255, 255)";
        while (parent) {
          const candidate = getComputedStyle(parent).backgroundColor;
          if (candidate && candidate !== "rgba(0, 0, 0, 0)" && candidate !== "transparent") { background = candidate; break; }
          parent = parent.parentElement;
        }
        return { selector, foreground: style.color, background, ratio: contrast(style.color, background), fontSize: parseFloat(style.fontSize), fontWeight: style.fontWeight };
      });
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        headings,
        smallTargets,
        clipped,
        bandOverlaps,
        bandTextOverflow,
        contrastSamples,
        options: document.querySelectorAll("[data-option-id]").length,
        routeLinks: document.querySelectorAll("a[data-route]").length,
        externalRuntimeResources: performance.getEntriesByType("resource").map((entry) => entry.name).filter((url) => !url.startsWith(location.origin) && !url.startsWith("data:")),
      };
    });
    view.runtimeErrors = errors;
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    view.axe = axe.violations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length, help: violation.help }));
    report.viewports[width] = view;
    if (view.documentWidth > view.viewportWidth) recordFailure(`${width}px: horizontal overflow ${view.documentWidth}/${view.viewportWidth}`);
    if (view.smallTargets.length) recordFailure(`${width}px: targets below 44px: ${JSON.stringify(view.smallTargets)}`);
    if (view.clipped.length) recordFailure(`${width}px: clipped text: ${view.clipped.join(", ")}`);
    if (view.bandOverlaps.length) recordFailure(`${width}px: time-band overlap: ${JSON.stringify(view.bandOverlaps)}`);
    if (view.bandTextOverflow.length) recordFailure(`${width}px: time-band text overflow: ${JSON.stringify(view.bandTextOverflow)}`);
    if (view.axe.length) recordFailure(`${width}px: axe violations: ${JSON.stringify(view.axe)}`);
    if (view.externalRuntimeResources.length) recordFailure(`${width}px: external runtime resources: ${view.externalRuntimeResources.join(", ")}`);
    if (errors.length) recordFailure(`${width}px: runtime errors: ${errors.join("; ")}`);
    for (const sample of view.contrastSamples) {
      const large = sample.fontSize >= 24 || (sample.fontSize >= 18.66 && Number(sample.fontWeight) >= 700);
      const minimum = large ? 3 : 4.5;
      if (sample.ratio + 0.01 < minimum) recordFailure(`${width}px: contrast ${sample.selector} ${sample.ratio.toFixed(2)} < ${minimum}`);
    }
    await context.close();
  }

  const failureContext = await browser.newContext({ viewport: { width: 375, height: 844 }, locale: "fr-FR", timezoneId: "Europe/Paris" });
  const failurePage = await failureContext.newPage();
  await failurePage.route("**/data/holidays.json", (route) => route.fulfill({ status: 503, body: "unavailable" }));
  await failurePage.goto(baseURL, { waitUntil: "networkidle" });
  await failurePage.getByLabel("Date d’arrivée").fill("2027-08-06");
  await failurePage.getByLabel("Heure d’arrivée").fill("10:00");
  await failurePage.getByRole("button", { name: "Vérifier les règles" }).click();
  report.states.holidayFailure = await failurePage.evaluate(() => ({
    errorVisible: !document.querySelector("#form-error").hidden,
    errorText: document.querySelector("#form-error").textContent.trim(),
    submitDisabled: document.querySelector("#rule-form button").disabled,
    busy: document.querySelector("#rule-form button").getAttribute("aria-busy"),
    resultHidden: document.querySelector("#rule-result").hidden,
    resultPeriod: document.querySelector("#rule-result").dataset.period,
    resultText: document.querySelector("#rule-result").textContent.trim(),
  }));
  const holidayFailure = report.states.holidayFailure;
  if (!holidayFailure.errorVisible || !holidayFailure.errorText.includes("calendrier") || holidayFailure.submitDisabled || holidayFailure.busy !== null || holidayFailure.resultHidden || holidayFailure.resultPeriod !== "exception-review" || !holidayFailure.resultText.includes("Calendrier des jours fériés non vérifié") || !holidayFailure.resultText.includes("2027") || !holidayFailure.resultText.includes("août") || holidayFailure.resultText.includes("exceptions indépendantes du calendrier s’appliquent également : dimanche") || !holidayFailure.resultText.includes("panneaux")) {
    recordFailure(`holiday failure state does not offer a prudent exception review: ${JSON.stringify(holidayFailure)}`);
  }
  const axe = await new AxeBuilder({ page: failurePage }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  report.states.holidayFailure.axe = axe.violations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length, help: violation.help }));
  if (report.states.holidayFailure.axe.length) recordFailure(`holiday failure result state has axe violations: ${JSON.stringify(report.states.holidayFailure.axe)}`);
  await failurePage.getByLabel("Heure d’arrivée").fill("11:00");
  report.states.holidayFailure.afterInput = await failurePage.evaluate(() => ({
    errorVisible: !document.querySelector("#form-error").hidden,
    errorText: document.querySelector("#form-error").textContent.trim(),
    resultHidden: document.querySelector("#rule-result").hidden,
  }));
  if (!report.states.holidayFailure.afterInput.errorVisible || !report.states.holidayFailure.afterInput.errorText.includes("calendrier") || !report.states.holidayFailure.afterInput.resultHidden) {
    recordFailure(`calendar warning is not persistent and stale result is not cleared: ${JSON.stringify(report.states.holidayFailure.afterInput)}`);
  }
  await failurePage.getByLabel("Date d’arrivée").fill("");
  await failurePage.getByRole("button", { name: "Vérifier les règles" }).click();
  const degradedValidationAxe = await new AxeBuilder({ page: failurePage }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  report.states.holidayFailure.validationAxe = degradedValidationAxe.violations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length, help: violation.help }));
  if (report.states.holidayFailure.validationAxe.length) recordFailure(`holiday failure validation state has axe violations: ${JSON.stringify(report.states.holidayFailure.validationAxe)}`);
  await failureContext.close();

  const successContext = await browser.newContext({ viewport: { width: 375, height: 844 }, locale: "fr-FR", timezoneId: "Europe/Paris" });
  const success = await successContext.newPage();
  await success.goto(baseURL, { waitUntil: "networkidle" });
  await success.getByLabel("Date d’arrivée").fill("2026-12-22");
  await success.getByLabel("Heure d’arrivée").fill("10:00");
  await success.getByRole("button", { name: "Vérifier les règles" }).click();
  const paidText = await success.locator("#rule-result").innerText();
  await success.getByLabel("Heure d’arrivée").fill("13:00");
  report.states.staleResultCleared = await success.locator("#rule-result").isHidden();
  if (!report.states.staleResultCleared) recordFailure("stale result remains visible after changing input");
  await success.getByRole("button", { name: "Vérifier les règles" }).click();
  report.states.ruleResults = { paidText, offChargeText: await success.locator("#rule-result").innerText() };
  if (!paidText.includes("Droits de stationnement généralement dus") || !report.states.ruleResults.offChargeText.includes("Période généralement hors redevance") || report.states.ruleResults.offChargeText.includes("Normalement non payant")) {
    recordFailure("paid/off-charge browser results do not preserve their scope");
  }
  await success.getByLabel("Date d’arrivée").fill("");
  await success.getByRole("button", { name: "Vérifier les règles" }).click();
  report.states.invalidInput = await success.evaluate(() => ({
    invalid: document.querySelector("#arrival-date").getAttribute("aria-invalid"),
    describedBy: document.querySelector("#arrival-date").getAttribute("aria-describedby"),
    inlineErrorVisible: !document.querySelector("#arrival-date-error").hidden,
    inlineError: document.querySelector("#arrival-date-error").textContent.trim(),
    focus: document.activeElement?.id,
    error: document.querySelector("#form-error").textContent.trim(),
    errorLink: document.querySelector("#form-error a")?.getAttribute("href"),
    errorLabel: document.querySelector("#form-error").getAttribute("aria-labelledby"),
  }));
  if (report.states.invalidInput.invalid !== "true" || report.states.invalidInput.describedBy !== "arrival-date-error" || !report.states.invalidInput.inlineErrorVisible || !report.states.invalidInput.inlineError || report.states.invalidInput.focus !== "form-error" || report.states.invalidInput.errorLink !== "#arrival-date" || report.states.invalidInput.errorLabel !== "form-error-title") {
    recordFailure(`invalid input is not accessibly associated: ${JSON.stringify(report.states.invalidInput)}`);
  }
  await successContext.close();
} catch (error) {
  recordFailure(error.stack || String(error));
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
  await writeFile(new URL("../test-results/layout-audit.json", import.meta.url), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ failures: report.failures, viewports: report.viewports, states: report.states }, null, 2));
}
if (report.failures.length) process.exit(1);
console.log("Layout, contrast, accessibility and state audit passed.");
