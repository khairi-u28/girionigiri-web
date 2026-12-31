import { useSyncExternalStore } from "react";
import type { MenuItem } from "@/types";
import { MAX_ITEM_QUANTITY } from "./validations";

export type Variant = "tidak" | "pedas" | "none";
/** Quantity per "menuId:variant". Lives in sessionStorage, so it survives a reload but not a closed tab. */
export type Cart = Record<string, number>;

const KEY = "giri-cart";
const EMPTY: Cart = {};
const listeners = new Set<() => void>();
let current: Cart | null = null;

function read(): Cart {
  if (current) return current;
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
    current = Object.fromEntries(
      Object.entries(stored ?? {}).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && Number(entry[1]) > 0 && Number(entry[1]) <= MAX_ITEM_QUANTITY,
      ),
    );
  } catch {
    current = EMPTY;
  }
  return current;
}

function write(next: Cart) {
  current = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the cart still works until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The cart, or null while the page is still being hydrated. */
export function useCart(): Cart | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function changeQuantity(menuId: string, variant: Variant, change: 1 | -1) {
  const key = `${menuId}:${variant}`;
  const { [key]: quantity = 0, ...rest } = read();
  const next = Math.min(quantity + change, MAX_ITEM_QUANTITY);
  write(next > 0 ? { ...rest, [key]: next } : rest);
}

export function clearCart() {
  write(EMPTY);
}

export interface CartLine {
  item: MenuItem;
  variant: Variant;
  quantity: number;
  label: string;
}

/** Variants a customer can choose. Only onigiri come mild or spicy. */
export function variantsOf(item: MenuItem): { variant: Variant; label: string }[] {
  if (item.category !== "onigiri") return [{ variant: "none", label: "" }];
  return [
    { variant: "tidak", label: "Biasa" },
    { variant: "pedas", label: "Pedas" },
  ];
}

/** Cart contents in menu order. Items that are no longer on the menu are left out. */
export function cartLines(cart: Cart | null, menu: MenuItem[]): CartLine[] {
  return menu.flatMap((item) =>
    variantsOf(item).flatMap(({ variant, label }) => {
      const quantity = cart?.[`${item.id}:${variant}`] ?? 0;
      return quantity ? [{ item, variant, quantity, label: label ? `${item.name} (${label})` : item.name }] : [];
    }),
  );
}

export function summarize(lines: CartLine[]) {
  return {
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.quantity * line.item.price, 0),
  };
}
