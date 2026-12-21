export const SOURCE_URLS = Object.freeze({
  "versailles-reglement": "https://paiementenligne.versailles.fr/faq#qst-6",
  "versailles-tarifs": "https://www.versailles.fr/349/se-deplacer/stationnements-et-parkings/tarifs-de-stationnement.htm",
});

const SPECIAL_AREAS = new Set([
  "jacques-boyceau",
  "gilbert-guingand",
  "leon-gatin",
  "pierre-coubertin",
]);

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
    sourceIds: ["versailles-reglement", "versailles-tarifs"],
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

  if (SPECIAL_AREAS.has(area)) {
    return makeResult(
      "exception-review",
      "Réglementation spécifique à vérifier",
      "Cette voie relève d’une réglementation spécifique (article 9 ou secteur Rive-Droite). Le simulateur général ne peut pas conclure ; consultez l’arrêté et les panneaux du tronçon.",
      ["Du 1er juin au 30 septembre, certaines de ces voies sont payantes tous les jours, y compris dimanche et jours fériés, sur les périodes 9h–12h30 et 14h–19h."],
    );
  }

  const [year, month] = date.split("-").map(Number);
  const yearHolidays = holidays[String(year)];
  if (!Array.isArray(yearHolidays)) {
    return makeResult(
      "exception-review",
      "Calendrier des jours fériés non vérifié",
      `Les jours fériés ${year} ne sont pas dans les fixtures vérifiées de cette page. Ajoutez un calendrier relu avant de conclure pour cette date.`,
    );
  }

  const isSunday = dayOfWeek(date) === 0;
  const isHoliday = yearHolidays.includes(date);
  const isAugust = month === 8;
  const minutes = minuteOfDay(time);
  const inPaidPeriod = (minutes >= 9 * 60 && minutes < 12 * 60 + 30)
    || (minutes >= 14 * 60 && minutes < 19 * 60);
  const timeLabel = inPaidPeriod
    ? "dans une période normalement payante (9h–12h30 ou 14h–19h)"
    : "en dehors des périodes normalement payantes";

  if (isSunday || isHoliday || isAugust) {
    const reasons = [
      isSunday ? "dimanche" : null,
      isHoliday ? "jour férié" : null,
      isAugust ? "mois d’août" : null,
    ].filter(Boolean).join(", ");
    return makeResult(
      "exception-review",
      "Vérification nécessaire sur place",
      `Date sélectionnée : ${reasons}, ${timeLabel}. La règle générale comporte des exceptions ; certaines voies restent payantes. Ne déduisez pas une gratuité générale.`,
      [
        "Des voies listées à l’article 12 restent notamment payantes le dimanche matin.",
        "En août, le stationnement payant est maintenu sur les voies énumérées à l’article 13.",
      ],
    );
  }

  if (inPaidPeriod) {
    return makeResult(
      "paid",
      "Normalement payant à cette heure",
      `Du lundi au samedi hors jour férié et hors exceptions, la redevance est normalement due ${timeLabel}. La durée maximale dépend du tronçon : 4h15 en zone rouge, 8h30 en zone verte ou orange dans l’arrêté consulté.`,
      ["Le tarif et la durée dépendent de la zone rouge, verte ou orange du tronçon exact."],
    );
  }

  return makeResult(
    "normally-free",
    "Normalement non payant à cette heure",
    `Du lundi au samedi hors jour férié et hors mois d’août, vous êtes ${timeLabel}. La règle générale prévoit notamment une pause de gratuité de 12h30 à 14h.`,
    ["Cette conclusion vaut pour la règle générale du secteur Chantiers, pas pour les voies à régime spécifique ni pour un parking en ouvrage."],
  );
}
