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
let calendarWarning = "";
let lastSubmission = "";

async function loadHolidays() {
  try {
    const response = await fetch(assetURL("data/holidays.json"));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    holidays = await response.json();
    calendarWarning = "";
    form.dataset.ready = "true";
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
  } catch (error) {
    holidays = {};
    calendarWarning = "Le calendrier des jours fériés n’a pas pu être chargé. Le simulateur demandera une vérification des exceptions ; consultez aussi les règles officielles ci-dessous.";
    form.dataset.ready = "degraded";
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    showError([{ field: "calendar", message: calendarWarning }]);
    console.error("Unable to load holiday fixtures", error);
  }
}

function showError(errors, { preserveResult = false } = {}) {
  if (!preserveResult) {
    resultBox.hidden = true;
    resultBox.replaceChildren();
  }
  errorBox.replaceChildren();
  for (const input of [dateInput, timeInput]) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    const fieldError = document.querySelector(`#${input.id}-error`);
    fieldError.hidden = true;
    fieldError.replaceChildren();
  }
  const title = document.createElement("p");
  title.id = "form-error-title";
  const validationFailure = errors.some((error) => error.field === "date" || error.field === "time" || error.field === "form");
  title.textContent = validationFailure ? "Corrigez les informations suivantes :" : "Information à vérifier :";
  errorBox.setAttribute("aria-labelledby", "form-error-title");
  const list = document.createElement("ul");
  for (const error of errors) {
    const item = document.createElement("li");
    if (error.field === "date" || error.field === "time") {
      const input = error.field === "date" ? dateInput : timeInput;
      const fieldError = document.querySelector(`#${input.id}-error`);
      fieldError.textContent = error.message;
      fieldError.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", fieldError.id);
      const link = document.createElement("a");
      link.href = error.field === "date" ? "#arrival-date" : "#arrival-time";
      link.textContent = error.message;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        input.focus({ preventScroll: true });
      });
      item.append(link);
    } else {
      item.textContent = error.message;
    }
    list.append(item);
  }
  errorBox.append(title, list);
  errorBox.hidden = false;
  if (!preserveResult) errorBox.focus();
}

function clearError() {
  errorBox.hidden = true;
  errorBox.replaceChildren();
  errorBox.removeAttribute("aria-labelledby");
  for (const input of [dateInput, timeInput]) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    const fieldError = document.querySelector(`#${input.id}-error`);
    fieldError.hidden = true;
    fieldError.replaceChildren();
  }
}

function renderResult(result, date, time) {
  if (calendarWarning) {
    showError([{ field: "calendar", message: calendarWarning }], { preserveResult: true });
  } else {
    clearError();
  }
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
  resultBox.append(title, context, explanation, list);
  for (const sourceId of result.sourceIds) {
    const source = document.createElement("a");
    source.href = SOURCE_URLS[sourceId];
    source.rel = "external";
    source.textContent = "Consulter l’arrêté municipal A 2022/1280";
    const externalNote = document.createElement("span");
    externalNote.className = "sr-only";
    externalNote.textContent = " (site externe)";
    source.append(externalNote);
    resultBox.append(source);
  }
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
    if (calendarWarning) {
      showError([{ field: "calendar", message: calendarWarning }], { preserveResult: true });
    }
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
