import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateRule, validateInput } from "../assets/rules.js";

const holidays = JSON.parse(readFileSync(new URL("./fixtures/holidays.json", import.meta.url), "utf8"));

const evaluate = (date, time, area = "chantiers-general") => evaluateRule({ date, time, area, holidays });

test("weekday paid interval boundaries", () => {
  const cases = [
    ["08:59", "normally-free"],
    ["09:00", "paid"],
    ["12:29", "paid"],
    ["12:30", "normally-free"],
    ["13:59", "normally-free"],
    ["14:00", "paid"],
    ["18:59", "paid"],
    ["19:00", "normally-free"],
    ["23:59", "normally-free"],
    ["00:00", "normally-free"],
  ];
  for (const [time, period] of cases) {
    assert.equal(evaluate("2026-12-22", time).period, period, time);
  }
});

test("Saturday follows the general rule", () => {
  assert.equal(evaluate("2026-12-19", "10:00").period, "paid");
  assert.equal(evaluate("2026-12-19", "13:00").period, "normally-free");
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

test("special Montreuil streets always require their own rule", () => {
  for (const area of ["jacques-boyceau", "gilbert-guingand", "leon-gatin", "pierre-coubertin"]) {
    for (const [date, time] of [["2026-12-22", "13:00"], ["2026-12-20", "10:00"], ["2026-07-01", "10:00"]]) {
      const result = evaluate(date, time, area);
      assert.equal(result.period, "exception-review");
      assert.match(result.explanation, /régle spécifique|rule spécifique|réglementation spécifique/i);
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
    ["2026-12-22", "10:00", "jacques-boyceau"],
  ];
  for (const [date, time, area] of cases) {
    const result = evaluate(date, time, area);
    assert.equal(result.date, date);
    assert.equal(result.time, time);
  }
});

test("years without explicit holiday fixtures require review rather than guessing", () => {
  const result = evaluate("2028-05-01", "10:00");
  assert.equal(result.period, "exception-review");
  assert.match(result.explanation, /calendrier|jours fériés/i);
});
