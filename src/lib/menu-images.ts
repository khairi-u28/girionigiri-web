/**
 * Stock photos used until the owner uploads a real one (`menu_items.image_url`).
 * Stored in /public so they cannot disappear. Sources: public/images/menu/CREDITS.md.
 */
const BY_NAME: [RegExp, string][] = [
  [/sapi/i, "sapi-lada-hitam"],
  [/tongkol|tuna/i, "tongkol-mayo"],
  [/kol|wortel|sayur/i, "kol-wortel-mayo"],
  [/ocha|matcha/i, "ocha-dingin"],
  [/jahe|susu/i, "susu-jahe"],
  [/pudd?ing/i, "silk-pudding"],
];

export function menuImage(item: { name: string; image_url: string | null }): string {
  if (item.image_url) return item.image_url;
  const match = BY_NAME.find(([pattern]) => pattern.test(item.name));
  return match ? `/images/menu/${match[1]}.webp` : "/placeholder-onigiri.svg";
}

/** Japanese sound effect on the photo. New characters need a new font subset, see src/app/fonts/README.md. */
const SOUNDS: [RegExp, string][] = [
  [/sapi/i, "ピリッ"],
  [/tongkol|tuna/i, "とろり"],
  [/kol|wortel|sayur/i, "シャキ"],
];

export function menuSound(name: string): string | undefined {
  return SOUNDS.find(([pattern]) => pattern.test(name))?.[1];
}
