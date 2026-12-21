import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateRule, validateInput } from "../assets/rules.js";

const holidays = JSON.parse(readFileSync(new URL("./fixtures/holidays.json", import.meta.url), "utf8"));

const evaluate = (date, time, area = "chantiers-general") => evaluateRule({ date, time, area, holidays });

test("weekday paid interval boundaries", () => {
  const cases = [
    ["08:59", "off-charge"],
    ["09:00", "paid"],
    ["12:29", "paid"],
    ["12:30", "off-charge"],
    ["13:59", "off-charge"],
    ["14:00", "paid"],
    ["18:59", "paid"],
    ["19:00", "off-charge"],
    ["23:59", "off-charge"],
    ["00:00", "off-charge"],
  ];
  for (const [time, period] of cases) {
    assert.equal(evaluate("2026-12-22", time).period, period, time);
  }
});

test("Saturday follows the general rule", () => {
  assert.equal(evaluate("2026-12-19", "10:00").period, "paid");
  assert.equal(evaluate("2026-12-19", "13:00").period, "off-charge");
});

test("Sunday and public holidays require exception review", () => {
  for (const date of ["2026-12-20", "2026-04-06", "2026-05-14", "2026-05-25", "2027-03-29", "2027-05-17"]) {
    const result = evaluate(date, "10:00");
    assert.equal(result.period, "exception-review", date);
    assert.match(result.explanation, /dimanche|jour férié/i);
    assert.ok(result.warnings.length >= 2);
  }
});

test("August requires review even on a weekday", () => {
  const result = evaluate("2027-08-03", "10:00");
  assert.equal(result.period, "exception-review");
  assert.match(result.explanation, /août/i);
  assert.ok(result.warnings.some((warning) => /août/i.test(warning)));
});

test("areas outside the general Chantiers on-street scope require review", () => {
  for (const area of ["parking-sceaux", "parking-europe", "rue-noailles-673668471", "jacques-boyceau"]) {
    for (const [date, time] of [["2026-12-22", "13:00"], ["2026-12-20", "10:00"], ["2026-07-01", "10:00"]]) {
      const result = evaluate(date, time, area);
      assert.equal(result.period, "exception-review");
      assert.match(result.explanation, /secteur Chantiers/i);
      assert.match(result.explanation, /panneaux/i);
    }
  }
});

test("results include municipal source traceability and signage warning", () => {
  const result = evaluate("2026-12-22", "10:00");
  assert.ok(result.sourceIds.includes("versailles-reglement"));
  assert.ok(result.warnings.some((warning) => /panneau|signalisation/i.test(warning)));
});

test("invalid and incomplete input returns actionable field errors", () => {
  for (const input of [
    { date: "", time: "10:00" },
    { date: "2026-12-22", time: "" },
    { date: "2026-02-30", time: "10:00" },
    { date: "22/12/2026", time: "10:00" },
    { date: "2026-12-22", time: "25:00" },
    { date: "2026-12-22", time: "10:60" },
  ]) {
    const result = validateInput(input);
    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.ok(result.errors.every((error) => error.field && error.message));
  }
  assert.deepEqual(validateInput({ date: "2026-12-22", time: "09:00" }), { valid: true, errors: [] });
});

test("results retain the requested local date and time in every branch", () => {
  const cases = [
    ["2026-12-22", "10:00", "chantiers-general"],
    ["2026-12-22", "13:00", "chantiers-general"],
    ["2026-12-20", "10:00", "chantiers-general"],
    ["2028-05-01", "10:00", "chantiers-general"],
    ["2026-12-22", "10:00", "parking-sceaux"],
  ];
  for (const [date, time, area] of cases) {
    const result = evaluate(date, time, area);
    assert.equal(result.date, date);
    assert.equal(result.time, time);
  }
});

test("off-charge periods distinguish charging time from permission to park", () => {
  const result = evaluate("2026-12-22", "13:00");
  assert.equal(result.period, "off-charge");
  assert.match(result.title, /hors redevance/i);
  assert.doesNotMatch(result.title, /normalement non payant|gratuit à/i);
  assert.match(result.explanation, /ne démontre pas/i);
  assert.ok(result.warnings.some((warning) => /zone|panneaux/i.test(warning)));
});

test("article 10 maximum durations are attributed to the consulted order", () => {
  const result = evaluate("2026-12-22", "10:00");
  assert.match(result.explanation, /article 10/i);
  assert.match(result.explanation, /4h15/);
  assert.match(result.explanation, /8h30/);
});

test("years without explicit holiday fixtures require review rather than guessing", () => {
  const result = evaluate("2028-05-01", "10:00");
  assert.equal(result.period, "exception-review");
  assert.match(result.explanation, /calendrier|jours fériés/i);
});

test("missing calendar preserves every independently detectable exception", () => {
  const result = evaluateRule({ date: "2028-08-06", time: "10:00", area: "chantiers-general", holidays: {} });
  assert.equal(result.period, "exception-review");
  assert.match(result.explanation, /2028/);
  assert.match(result.explanation, /calendrier|jours fériés/i);
  assert.match(result.explanation, /dimanche/i);
  assert.match(result.explanation, /août/i);
  assert.ok(result.warnings.some((warning) => /dimanche/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /août/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /panneaux|signalisation/i.test(warning)));
  assert.equal(result.date, "2028-08-06");
  assert.equal(result.time, "10:00");
});

test("missing calendar on an ordinary weekday still requires calendar review", () => {
  const result = evaluateRule({ date: "2028-05-02", time: "13:00", area: "chantiers-general", holidays: {} });
  assert.equal(result.period, "exception-review");
  assert.match(result.explanation, /calendrier|jours fériés/i);
  assert.doesNotMatch(result.explanation, /Les exceptions indépendantes du calendrier s’appliquent également/i);
  assert.doesNotMatch(result.period, /paid|off-charge/);
});
