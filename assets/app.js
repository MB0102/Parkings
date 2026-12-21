import {
  evaluateRule,
  localDateValue,
  localTimeValue,
  validateInput,
  SOURCE_URLS,
} from "./rules.js";

const assetURL = (path) => new URL(path, document.baseURI).href;
const form = document.querySelector("#rule-form");
const dateInput = document.querySelector("#arrival-date");
const timeInput = document.querySelector("#arrival-time");
const errorBox = document.querySelector("#form-error");
const resultBox = document.querySelector("#rule-result");
form.hidden = false;
const submitButton = form.querySelector("button[type='submit']");
submitButton.disabled = true;
submitButton.setAttribute("aria-busy", "true");
let holidays = {};
let lastSubmission = "";

async function loadHolidays() {
  try {
    const response = await fetch(assetURL("data/holidays.json"));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    holidays = await response.json();
    form.dataset.ready = "true";
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
  } catch (error) {
    showError([{ field: "form", message: "Le calendrier n’a pas pu être chargé. Rechargez la page ou consultez directement les règles officielles ci-dessous." }]);
    form.querySelector("button[type='submit']").disabled = true;
    submitButton.removeAttribute("aria-busy");
    console.error("Unable to load holiday fixtures", error);
  }
}

function showError(errors) {
  resultBox.hidden = true;
  resultBox.replaceChildren();
  errorBox.replaceChildren();
  const title = document.createElement("p");
  title.textContent = "Corrigez les informations suivantes :";
  const list = document.createElement("ul");
  for (const error of errors) {
    const item = document.createElement("li");
    item.textContent = error.message;
    list.append(item);
  }
  errorBox.append(title, list);
  errorBox.hidden = false;
  errorBox.focus();
}

function clearError() {
  errorBox.hidden = true;
  errorBox.replaceChildren();
  for (const input of [dateInput, timeInput]) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

function renderResult(result, date, time) {
  clearError();
  resultBox.replaceChildren();
  resultBox.dataset.period = result.period;
  const title = document.createElement("h3");
  title.textContent = result.title;
  const context = document.createElement("p");
  context.className = "result-context";
  context.textContent = `${date.split("-").reverse().join("/")} à ${time} · secteur Chantiers`;
  const explanation = document.createElement("p");
  explanation.textContent = result.explanation;
  const list = document.createElement("ul");
  for (const warning of result.warnings) {
    const item = document.createElement("li");
    item.textContent = warning;
    list.append(item);
  }
  const source = document.createElement("a");
  source.href = SOURCE_URLS["versailles-reglement"];
  source.rel = "external";
  source.textContent = "Consulter les plans et la réglementation officiels";
  resultBox.append(title, context, explanation, list, source);
  resultBox.hidden = false;
  resultBox.focus({ preventScroll: true });
  resultBox.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = dateInput.value;
  const time = timeInput.value;
  const validation = validateInput({ date, time });
  if (!validation.valid) {
    for (const input of [dateInput, timeInput]) {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
    for (const error of validation.errors) {
      const input = error.field === "date" ? dateInput : timeInput;
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "form-error");
    }
    showError(validation.errors);
    return;
  }
  const submission = `${date}T${time}`;
  lastSubmission = submission;
  try {
    renderResult(evaluateRule({ date, time, holidays }), date, time);
  } catch (error) {
    showError([{ field: "form", message: "La règle n’a pas pu être calculée. Vérifiez la date et l’heure, puis réessayez." }]);
    console.error(error);
  }
});

for (const input of [dateInput, timeInput]) {
  input.addEventListener("input", () => {
    clearError();
    if (resultBox.hidden === false && lastSubmission !== `${dateInput.value}T${timeInput.value}`) {
      resultBox.hidden = true;
      resultBox.replaceChildren();
      lastSubmission = "";
    }
  });
}

dateInput.value = localDateValue();
timeInput.value = localTimeValue();
loadHolidays();
