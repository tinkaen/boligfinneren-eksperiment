import { test } from "node:test";
import assert from "node:assert/strict";
import {
  indexFactor,
  typicalPrice,
  withinBudget,
  withinTime,
  sortResults,
  bestPattern,
  formatMinutes,
  formatKr,
  nextWeekdayMorning,
} from "../src/js/logic.js";

test("indexFactor beregner forholdet mellom siste og baseline-indeks", () => {
  assert.equal(indexFactor(177.2, 172.9), 177.2 / 172.9);
  assert.equal(indexFactor(null, 172.9), 1, "mangler siste verdi → ingen justering");
  assert.equal(indexFactor(177.2, null), 1, "mangler baseline → ingen justering");
});

test("typicalPrice regner kvadratmeterpris om til pris for 55 m², avrundet til 10 000", () => {
  assert.equal(typicalPrice(85000), 4_680_000); // 85 000 × 55 = 4 675 000 → 4 680 000
  assert.equal(typicalPrice(85000, 1.05), 4_910_000);
  assert.equal(typicalPrice(100000, 1, 40), 4_000_000);
});

test("withinBudget: Tøyen er innenfor 6 mill, Frogner er ikke", () => {
  const toyen = { sqmPrice: 85000 };
  const frogner = { sqmPrice: 110000 };
  assert.equal(withinBudget(toyen, 6_000_000), true);
  assert.equal(withinBudget(frogner, 6_000_000), false);
});

test("withinTime sammenlikner sekunder mot maks minutter", () => {
  assert.equal(withinTime(900, 15), true);
  assert.equal(withinTime(901, 15), false);
});

test("sortResults sorterer billigst først, deretter kortest reisetid", () => {
  const sorted = sortResults([
    { price: 5_000_000, durationSeconds: 600 },
    { price: 4_000_000, durationSeconds: 900 },
    { price: 4_000_000, durationSeconds: 300 },
  ]);
  assert.deepEqual(
    sorted.map((r) => [r.price, r.durationSeconds]),
    [
      [4_000_000, 300],
      [4_000_000, 900],
      [5_000_000, 600],
    ]
  );
});

test("bestPattern velger raskeste reisemønster", () => {
  assert.equal(bestPattern([{ duration: 700 }, { duration: 500 }, { duration: 900 }]).duration, 500);
  assert.equal(bestPattern([]), null);
  assert.equal(bestPattern(undefined), null);
});

test("formatMinutes runder til hele minutter", () => {
  assert.equal(formatMinutes(797), "13 min");
  assert.equal(formatMinutes(60), "1 min");
});

test("formatKr viser millioner med komma", () => {
  assert.equal(formatKr(4_680_000), "4,7 mill. kr");
  assert.equal(formatKr(6_000_000), "6 mill. kr");
});

test("nextWeekdayMorning hopper over helg og gir kl. 08:00", () => {
  // Fredag → mandag
  const friday = new Date("2026-07-10T12:00:00");
  const monday = nextWeekdayMorning(friday);
  assert.equal(monday.getDay(), 1);
  assert.equal(monday.getHours(), 8);
  assert.equal(monday.getDate(), 13);

  // Tirsdag → onsdag
  const tuesday = new Date("2026-07-07T12:00:00");
  const wednesday = nextWeekdayMorning(tuesday);
  assert.equal(wednesday.getDay(), 3);
  assert.equal(wednesday.getDate(), 8);
});
