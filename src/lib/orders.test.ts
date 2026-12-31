import assert from "node:assert/strict";
import { test } from "node:test";
import { splitMenuName, stageOf } from "./orders.ts";

test("stageOf puts every order in the stage of its next task", () => {
  const stage = (order_status: string, payment_method: string, payment_status: string) =>
    stageOf({ order_status, payment_method, payment_status } as Parameters<typeof stageOf>[0]);
  assert.equal(stage("received", "qris", "pending"), "check");
  assert.equal(stage("received", "qris", "paid"), "cook");
  assert.equal(stage("received", "cod", "pending"), "cook");
  assert.equal(stage("processing", "qris", "pending"), "deliver");
  assert.equal(stage("processing", "cod", "paid"), "deliver");
  assert.equal(stage("delivered", "cod", "pending"), "collect");
  assert.equal(stage("delivered", "qris", "paid"), "done");
});

test("splitMenuName", () => {
  assert.deepEqual(splitMenuName("Tongkol Mayo (Tidak Pedas)"), { name: "Tongkol Mayo", variant: "Biasa" });
  assert.deepEqual(splitMenuName("Tongkol Mayo (Pedas)"), { name: "Tongkol Mayo", variant: "Pedas" });
  assert.deepEqual(splitMenuName("Ocha (Besar)"), { name: "Ocha (Besar)" });
});
