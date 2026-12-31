import assert from "node:assert/strict";
import { test } from "node:test";
import { menuImage } from "./menu-images.ts";

test("menuImage prefers the uploaded photo, then a match by name, then the placeholder", () => {
  const img = (name: string, image_url: string | null = null) => menuImage({ name, image_url });
  assert.equal(img("Sapi Lada Hitam", "https://x/a.jpg"), "https://x/a.jpg");
  assert.equal(img("Sapi Lada Hitam"), "/images/menu/sapi-lada-hitam.webp");
  assert.equal(img("Tongkol Mayo"), "/images/menu/tongkol-mayo.webp"); // contains "kol"
  assert.equal(img("Kol Wortel Mayo"), "/images/menu/kol-wortel-mayo.webp");
  assert.equal(img("Susu Jahe Asli"), "/images/menu/susu-jahe.webp");
  assert.equal(img("Silk Pudding"), "/images/menu/silk-pudding.webp");
  assert.equal(img("Menu Baru"), "/placeholder-onigiri.svg");
});
