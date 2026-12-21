export const SOURCE_URLS = Object.freeze({
  "versailles-reglement": "https://paiementenligne.versailles.fr/VER0038/Nouvelle%20r%C3%A8glementation%20du%20stationnement%20payant.pdf?version=20260707131008",
});

const pad = (value) => String(value).padStart(2, "0");

export function localDateValue(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function localTimeValue(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isRealIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day;
}

export function validateInput({ date, time } = {}) {
  const errors = [];
  if (!date) {
    errors.push({ field: "date", message: "Indiquez une date valide pour vérifier la règle applicable." });
  } else if (!isRealIsoDate(date)) {
    errors.push({ field: "date", message: "Saisissez une date valide au format AAAA-MM-JJ." });
  }
  if (!time) {
    errors.push({ field: "time", message: "Indiquez une heure d’arrivée." });
  } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    errors.push({ field: "time", message: "Saisissez une heure valide entre 00:00 et 23:59." });
  }
  return { valid: errors.length === 0, errors };
}

function minuteOfDay(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function dayOfWeek(date) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function baseResult(period, title, explanation, warnings = []) {
  return {
    period,
    title,
    explanation,
    warnings: [
      "Cette estimation ne remplace pas les panneaux, les marquages au sol ni les arrêtés temporaires sur place.",
      ...warnings,
    ],
    sourceIds: ["versailles-reglement"],
  };
}

export function evaluateRule({ date, time, area = "chantiers-general", holidays = {} } = {}) {
  const validation = validateInput({ date, time });
  if (!validation.valid) {
    throw new TypeError(validation.errors.map((error) => error.message).join(" "));
  }

  const makeResult = (period, title, explanation, warnings = []) => ({
    date,
    time,
    ...baseResult(period, title, explanation, warnings),
  });

  if (area !== "chantiers-general") {
    return makeResult(
      "exception-review",
      "Réglementation spécifique à vérifier",
      "Ce simulateur couvre uniquement les périodes générales de redevance de la voirie du secteur Chantiers. Pour ce parking ou cette autre voie, consultez le régime qui lui est propre, l’arrêté municipal et les panneaux sur place.",
      ["Les périodes générales de Chantiers ne s’appliquent pas automatiquement aux parkings, aux autres secteurs ni aux voies soumises à une exception."],
    );
  }

  const [year, month] = date.split("-").map(Number);
  const yearHolidays = holidays[String(year)];
  const calendarVerified = Array.isArray(yearHolidays);
  const isSunday = dayOfWeek(date) === 0;
  const isHoliday = calendarVerified && yearHolidays.includes(date);
  const isAugust = month === 8;
  const minutes = minuteOfDay(time);
  const inPaidPeriod = (minutes >= 9 * 60 && minutes < 12 * 60 + 30)
    || (minutes >= 14 * 60 && minutes < 19 * 60);
  const timeLabel = inPaidPeriod
    ? "entre 9h et 12h30 ou entre 14h et 19h"
    : "en dehors de ces périodes";
  const scopeWarning = "Cette estimation porte uniquement sur les périodes générales de redevance des emplacements payants de voirie. Elle ne s’applique pas aux parkings comme Sceaux ou Europe et ne démontre ni l’autorisation de stationner ni la gratuité du tronçon : identifiez sa zone et ses panneaux.";
  const sundayWarning = "Certaines voies listées à l’article 12 restent payantes le dimanche de 9h à 12h30.";
  const augustWarning = "En août, l’article 13 maintient le paiement sur les voies qu’il énumère ; Noailles et Limoges n’y figurent pas dans le document consulté, mais les panneaux et arrêtés actuels restent à vérifier.";

  if (!calendarVerified) {
    const knownExceptions = [
      isSunday ? "dimanche" : null,
      isAugust ? "mois d’août" : null,
    ].filter(Boolean);
    const exceptionExplanation = knownExceptions.length
      ? ` Les exceptions indépendantes du calendrier s’appliquent également : ${knownExceptions.join(" et ")}.`
      : " Ni le dimanche ni le mois d’août ne sont détectés pour cette date, mais cela ne suffit pas à conclure.";
    return makeResult(
      "exception-review",
      "Calendrier des jours fériés non vérifié",
      `Les jours fériés ${year} ne sont pas dans les fixtures vérifiées de cette page. Ajoutez un calendrier relu avant de conclure pour cette date.${exceptionExplanation} Consultez les articles 12 et 13, les voies listées et les panneaux sur place.`,
      [
        scopeWarning,
        "L’absence de calendrier vérifié ne permet pas de confirmer ni d’exclure un jour férié pour cette date.",
        ...(isSunday ? [sundayWarning] : []),
        ...(isAugust ? [augustWarning] : []),
      ],
    );
  }

  if (isSunday || isHoliday || isAugust) {
    const reasons = [
      isSunday ? "dimanche" : null,
      isHoliday ? "jour férié" : null,
      isAugust ? "mois d’août" : null,
    ].filter(Boolean).join(", ");
    return makeResult(
      "exception-review",
      "Vérification nécessaire sur place",
      `Date sélectionnée : ${reasons}, ${timeLabel}. Pour les emplacements payants de voirie concernés, l’article 12 prévoit généralement une exception le dimanche, les jours fériés et en août, mais des voies listées conservent un régime particulier. Cette règle de voirie ne s’applique pas aux parkings Sceaux ou Europe et ne démontre pas que le tronçon choisi est concerné.`,
      [scopeWarning, ...(isSunday ? [sundayWarning] : []), ...(isAugust ? [augustWarning] : [])],
    );
  }

  if (inPaidPeriod) {
    return makeResult(
      "paid",
      "Droits de stationnement généralement dus",
      `Sur les emplacements payants de voirie du secteur Chantiers concernés, du lundi au samedi hors jour férié et hors août, la redevance est normalement due ${timeLabel}. L’article 10 de l’arrêté consulté prévoit une durée maximale de 4h15 en zone rouge et de 8h30 en zone verte ou orange ; identifiez la zone et les panneaux du tronçon.`,
      [scopeWarning, "Cette indication ne prouve pas que le tronçon choisi est un emplacement payant délimité."],
    );
  }

  return makeResult(
    "off-charge",
    "Période généralement hors redevance, tronçon à vérifier",
    `Pour les emplacements payants de voirie du secteur Chantiers concernés, l’article 12 prévoit généralement l’absence de redevance ${timeLabel}, du lundi au samedi hors jour férié et hors août. Cela ne démontre pas que le tronçon choisi est un emplacement payant délimité, ni que le stationnement y est autorisé ou gratuit.`,
    [scopeWarning, "Vérifiez la zone, les emplacements délimités, les restrictions locales et les arrêtés actuels avant de vous garer."],
  );
}
