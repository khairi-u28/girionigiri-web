import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateOrderTotal, deadlineText, getMinDeliveryDate, normalizePhone, relativeMorning, todayWIB } from "./utils.ts";

const wib = (time: string) => new Date(`2026-12-30T${time}+07:00`);

test("todayWIB is the Jakarta date during the 00:00-07:00 production window", () => {
  assert.equal(todayWIB(wib("03:00:00")), "2026-12-30");
  assert.equal(todayWIB(wib("23:59:59")), "2026-12-30");
});

test("cut-off: tomorrow up to the cut-off, the day after once it has passed", () => {
  assert.equal(getMinDeliveryDate("21:00", wib("00:00:00")), "2026-12-31");
  assert.equal(getMinDeliveryDate("21:00", wib("21:00:00")), "2026-12-31");
  assert.equal(getMinDeliveryDate("21:00", wib("21:00:01")), "2027-01-01");
  assert.equal(getMinDeliveryDate("21:00:00", wib("21:00:01")), "2027-01-01");
});

test("normalizePhone", () => {
  for (const input of ["081234567890", "+62812-3456-7890", "62812 3456 7890"]) {
    assert.equal(normalizePhone(input), "6281234567890");
  }
});

test("calculateOrderTotal uses menu prices", () => {
  const menu = [{ id: "a", price: 12000 }, { id: "b", price: 5000 }] as Parameters<typeof calculateOrderTotal>[1];
  assert.equal(calculateOrderTotal([{ menu_id: "a", quantity: 2 }, { menu_id: "b", quantity: 1 }], menu), 29000);
});

test("deadlineText counts down only in the last three hours", () => {
  assert.equal(deadlineText("21:00:00", wib("09:00:00")), "Pesan sebelum pukul 21.00");
  assert.equal(deadlineText("21:00", wib("18:00:00")), "Tinggal 3 jam lagi");
  assert.equal(deadlineText("21:00", wib("19:15:00")), "Tinggal 1 jam 45 menit lagi");
  assert.equal(deadlineText("21:00", wib("20:48:30")), "Tinggal 12 menit lagi");
  assert.equal(deadlineText("21:00", wib("21:30:00")), "Pesan sebelum besok pukul 21.00");
});

test("relativeMorning", () => {
  const now = wib("02:00:00");
  assert.equal(relativeMorning("2026-12-31", now), "besok pagi");
  assert.equal(relativeMorning("2027-01-01", now), "lusa pagi");
  assert.equal(relativeMorning("2027-01-02", now), "Sabtu pagi");
});
