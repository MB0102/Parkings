import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";

const curated = JSON.parse(readFileSync(new URL("../data/parking-options.json", import.meta.url), "utf8"));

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
  const unnamedControls = await page.locator("a, button, input, summary").evaluateAll((elements) => elements.filter((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (style.display === "none" || style.visibility === "hidden" || rect.width === 0) return false;
    const labels = element.id ? [...document.querySelectorAll(`label[for='${element.id}']`)] : [];
    const name = element.getAttribute("aria-label") || element.textContent?.trim() || labels.map((label) => label.textContent.trim()).join(" ") || element.getAttribute("title");
    return !name;
  }).map((element) => element.outerHTML.slice(0, 160)));
  check(unnamedControls.length === 0, `Every visible control has an accessible text source${unnamedControls.length ? `: ${unnamedControls.join("; ")}` : ""}`);
  const sourceLinkCount = await page.locator("#rule-result a").count();
  check(sourceLinkCount === 0, "No stale result source links before first submission");
  check(await page.locator("h1").evaluate((element) => element.textContent.replace(/\s+/g, " ").trim()) === "Où se garer près de Versailles-Chantiers.", "H1 accessible name preserves word separation");
  check(await page.locator("[data-option-id]").count() === 4, "Four sourced options are rendered");
  check(await page.locator("[data-option-id='parking-sceaux'][data-category='paid-fallback']").count() === 1, "Sceaux is explicitly a paid fallback");
  check(await page.locator("[data-option-id='rue-vergennes']").count() === 0, "Contradictory Vergennes street-wide option is absent");
  check((await page.locator("body").innerText()).toLowerCase().includes("disponibilité"), "Availability caveat is visible");
  check(await page.locator("a[data-route]").count() === 4, "Every option has a route action");
  const firstRoute = await page.locator("a[data-route]").first().getAttribute("href");
  check(firstRoute.includes("48.797984") && firstRoute.includes("2.1345623"), "Route uses documented coordinates");

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseURL, { waitUntil: "networkidle" });
    for (const option of curated.options) {
      const link = page.locator(`[data-option-id='${option.id}'] a[data-route]`);
      check(await link.getAttribute("href") === option.route.url, `${width}px ${option.id}: route destination matches curated JSON`);
      const navigations = [];
      const onRequest = (request) => {
        if (request.isNavigationRequest() && request.url().startsWith("https://www.google.com/maps/")) navigations.push(request.url());
      };
      page.on("request", onRequest);
      await page.route("https://www.google.com/maps/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>Route intercepted</title>" }));
      await link.click();
      await page.waitForLoadState("domcontentloaded");
      page.off("request", onRequest);
      await page.unroute("https://www.google.com/maps/**");
      check(navigations.includes(option.route.url), `${width}px ${option.id}: route action activates documented external destination`);
      await page.goto(baseURL, { waitUntil: "networkidle" });
    }
  }

  await page.getByLabel("Date d’arrivée").fill("2026-12-22");
  await page.getByLabel("Heure d’arrivée").fill("10:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("Droits de stationnement généralement dus"), "Weekday paid-period result");
  check(await page.locator("#rule-result a[href='https://paiementenligne.versailles.fr/VER0038/Nouvelle%20r%C3%A8glementation%20du%20stationnement%20payant.pdf?version=20260707131008']").count() === 1, "Every rule source ID renders its official link");
  await page.getByLabel("Heure d’arrivée").fill("13:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check((await page.locator("#rule-result").innerText()).includes("Période généralement hors redevance"), "Lunch-break result requires segment review");
  check(!(await page.locator("#rule-result").innerText()).includes("Normalement non payant"), "Lunch-break result does not imply a free segment");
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
  check(await page.locator("#arrival-date").getAttribute("aria-describedby") === "arrival-date-error", "Inline date error is programmatically associated");
  check(await page.locator("#arrival-date-error").isVisible(), "Inline date error remains visible beside the field");
  check(await page.getByLabel("Heure d’arrivée").inputValue() === "10:00", "Failed submission preserves the valid time input");
  check(await page.locator("#form-error a[href='#arrival-date']").count() === 1, "Error summary links to the invalid date field");
  check(await page.locator("#form-error").getAttribute("aria-labelledby") === "form-error-title", "Error summary has an accessible name");
  await page.locator("#form-error a[href='#arrival-date']").click();
  check(await page.evaluate(() => document.activeElement?.id === "arrival-date"), "Error link restores focus to the invalid field");
  await page.getByLabel("Heure d’arrivée").fill("");
  await page.getByRole("button", { name: "Vérifier les règles" }).click();
  check(await page.locator("#form-error a[href='#arrival-date']").count() === 1 && await page.locator("#form-error a[href='#arrival-time']").count() === 1, "Error summary links to every invalid field");
  check(await page.locator("#arrival-time-error").isVisible() && await page.getByLabel("Heure d’arrivée").getAttribute("aria-describedby") === "arrival-time-error", "Inline time error is visible and associated");
  await page.locator("#form-error a[href='#arrival-date']").click();
  await accessibilityScan(page, "error state");

  await page.getByLabel("Date d’arrivée").fill("2026-12-22");
  await page.getByLabel("Heure d’arrivée").fill("09:00");
  await page.getByRole("button", { name: "Vérifier les règles" }).focus();
  await page.keyboard.press("Enter");
  check((await page.locator("#rule-result").innerText()).includes("Droits de stationnement généralement dus"), "Form submits by keyboard");
  await accessibilityScan(page, "result state");

  const motionContext = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 1440, height: 900 } });
  const motionPage = await motionContext.newPage();
  await motionPage.goto(baseURL, { waitUntil: "networkidle" });
  await motionPage.addStyleTag({ content: "#rule-result { animation-play-state: paused !important; animation-delay: -90ms !important; }" });
  await motionPage.getByLabel("Date d’arrivée").fill("2026-12-22");
  await motionPage.getByLabel("Heure d’arrivée").fill("10:00");
  await motionPage.getByRole("button", { name: "Vérifier les règles" }).click();
  const motionState = await motionPage.locator("#rule-result").evaluate((element) => element.getAnimations().map((animation) => ({ playState: animation.playState })));
  check(motionState.length === 1 && motionState[0].playState === "paused", "Result transition is present for deterministic mid-animation contrast audit");
  await accessibilityScan(motionPage, "mid-animation result state");
  await motionContext.close();

  const externalLinksWithoutNotice = await page.locator('a[href^="https://"]').evaluateAll((links) => links.filter((link) => !`${link.textContent} ${link.getAttribute("aria-label") || ""}`.includes("site externe")).map((link) => link.href));
  check(externalLinksWithoutNotice.length === 0, `Every external link identifies its external destination${externalLinksWithoutNotice.length ? `: ${externalLinksWithoutNotice.join(", ")}` : ""}`);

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
  await reducedPage.goto(baseURL, { waitUntil: "networkidle" });
  const motion = await reducedPage.evaluate(() => ({
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    resultAnimation: getComputedStyle(document.querySelector("#rule-result")).animationName,
    resultTransition: getComputedStyle(document.querySelector("#rule-result")).transitionDuration,
  }));
  check(motion.scrollBehavior === "auto" && motion.resultAnimation === "none" && (motion.resultTransition === "0s" || parseFloat(motion.resultTransition) <= 0.01), "Reduced-motion preference removes scrolling, animation and result transition");
  await reduced.close();

  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 844 } });
  const nojsPage = await nojs.newPage();
  await nojsPage.goto(baseURL);
  for (const item of await nojsPage.locator("details").all()) await item.locator("summary").click();
  check(await nojsPage.locator("[data-option-id]").count() === 4, "Core options remain readable without JavaScript");
  for (const option of curated.options) {
    const item = nojsPage.locator(`[data-option-id='${option.id}']`);
    const text = await item.innerText();
    check(text.includes(option.name) && text.includes(option.summary), `${option.id}: name and summary remain readable without JavaScript`);
    for (const limitation of option.limitations) {
      check(text.includes(limitation), `${option.id}: limitation remains readable without JavaScript`);
    }
    for (const source of option.sources) {
      check(await item.locator(`.source-links a[href='${source.url}']`).count() === 1, `${option.id}: source ${source.id} remains linked without JavaScript`);
    }
    check(await item.locator(`a[data-route][href='${option.route.url}']`).count() === 1, `${option.id}: route remains linked without JavaScript`);
  }
  check(await nojsPage.getByRole("link", { name: /Tarifs de stationnement/ }).count() >= 1, "Official source links remain without JavaScript");
  check(await nojsPage.locator("#rule-form").isHidden(), "Unavailable JS form is not presented as operational");
  await nojs.close();

  const unavailable = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 375, height: 844 } });
  const unavailablePage = await unavailable.newPage();
  await unavailablePage.route("**/data/holidays.json", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "unavailable" }));
  await unavailablePage.goto(baseURL, { waitUntil: "networkidle" });
  const unavailableButton = unavailablePage.getByRole("button", { name: "Vérifier les règles" });
  check(await unavailableButton.isEnabled(), "Rule submission remains available when the holiday calendar cannot load");
  check((await unavailablePage.locator("#form-error").innerText()).includes("calendrier"), "Calendar loading failure remains visibly announced");
  await unavailablePage.getByLabel("Date d’arrivée").fill("2027-08-06");
  await unavailablePage.getByLabel("Heure d’arrivée").fill("10:00");
  await unavailableButton.focus();
  await unavailablePage.keyboard.press("Enter");
  const unavailableText = await unavailablePage.locator("#rule-result").innerText();
  check((await unavailablePage.locator("#form-error-title").innerText()) === "Information à vérifier :", "Calendar degradation is labelled as a warning rather than a validation error");
  check(await unavailablePage.evaluate(() => document.activeElement?.id === "rule-result"), "Calendar result receives focus after keyboard submission");
  await accessibilityScan(unavailablePage, "unavailable-calendar result state");

  const unavailableMotionContext = await browser.newContext({ locale: "fr-FR", timezoneId: "Europe/Paris", viewport: { width: 375, height: 844 } });
  const unavailableMotionPage = await unavailableMotionContext.newPage();
  await unavailableMotionPage.route("**/data/holidays.json", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "unavailable" }));
  await unavailableMotionPage.goto(baseURL, { waitUntil: "networkidle" });
  await unavailableMotionPage.addStyleTag({ content: "#rule-result { animation-play-state: paused !important; animation-delay: -90ms !important; }" });
  await unavailableMotionPage.getByLabel("Date d’arrivée").fill("2027-08-06");
  await unavailableMotionPage.getByLabel("Heure d’arrivée").fill("10:00");
  await unavailableMotionPage.getByRole("button", { name: "Vérifier les règles" }).click();
  const unavailableMotionState = await unavailableMotionPage.locator("#rule-result").evaluate((element) => element.getAnimations().map((animation) => ({ playState: animation.playState })));
  check(unavailableMotionState.length === 1 && unavailableMotionState[0].playState === "paused", "Unavailable-calendar transition is present for deterministic mid-animation contrast audit");
  await accessibilityScan(unavailableMotionPage, "unavailable-calendar mid-animation result state");
  await unavailableMotionContext.close();

  check(await unavailablePage.locator("#rule-result").getAttribute("data-period") === "exception-review", "Unavailable calendar returns exception-review rather than a paid/free conclusion");
  check(unavailableText.includes("Calendrier des jours fériés non vérifié") && unavailableText.includes("2027"), "Unavailable calendar identifies the unverified year");
  check(unavailableText.includes("août") && unavailableText.includes("article 13") && !unavailableText.includes("exceptions indépendantes du calendrier s’appliquent également : dimanche"), "Unavailable calendar detects August independently without inventing Sunday");
  check(unavailableText.includes("panneaux") && unavailableText.includes("articles 12 et 13") && unavailableText.includes("article 13"), "Unavailable calendar preserves signage and special-zone warnings");
  check((await unavailablePage.locator("#form-error").innerText()).includes("calendrier"), "Calendar warning remains visible alongside the prudent result");
  await unavailablePage.getByLabel("Date d’arrivée").fill("2027-08-01");
  await unavailableButton.click();
  const combinedText = await unavailablePage.locator("#rule-result").innerText();
  check(combinedText.includes("dimanche et mois d’août") && combinedText.includes("article 12") && combinedText.includes("article 13"), "Unavailable calendar preserves combined Sunday and August exceptions and their listed-street warnings");
  await unavailablePage.getByLabel("Date d’arrivée").fill("2027-12-22");
  await unavailableButton.click();
  const ordinaryText = await unavailablePage.locator("#rule-result").innerText();
  check(ordinaryText.includes("Ni le dimanche ni le mois d’août ne sont détectés") && ordinaryText.includes("cela ne suffit pas à conclure"), "Ordinary unavailable-calendar input does not invent an exception or a paid/free conclusion");
  await unavailablePage.getByLabel("Heure d’arrivée").fill("11:00");
  check(await unavailablePage.locator("#rule-result").isHidden(), "Changing input clears a stale unavailable-calendar result");
  check((await unavailablePage.locator("#form-error").innerText()).includes("calendrier"), "Changing input does not erase the calendar warning");
  await unavailablePage.getByLabel("Date d’arrivée").fill("");
  await unavailableButton.click();
  const unavailableValidationText = await unavailablePage.locator("#form-error").innerText();
  check(unavailableValidationText.includes("Indiquez une date valide") && !unavailableValidationText.includes("calendrier"), "Validation errors replace rather than hide behind the persistent calendar warning");
  check((await unavailablePage.locator("#form-error-title").innerText()) === "Corrigez les informations suivantes :", "Validation keeps its corrective heading during calendar failure");
  check(await unavailablePage.evaluate(() => document.activeElement?.id === "form-error"), "Validation receives focus during calendar failure");
  await accessibilityScan(unavailablePage, "unavailable-calendar validation state");
  check(await unavailablePage.locator("#arrival-date").getAttribute("aria-invalid") === "true", "Validation remains associated during calendar failure");
  check(await unavailablePage.locator("#rule-result").isHidden(), "Invalid input does not expose a stale result during calendar failure");
  await unavailable.close();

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
