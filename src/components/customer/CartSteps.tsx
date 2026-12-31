"use client";

import type { MenuItem } from "@/types";
import { cartLines, useCart } from "@/lib/cart";
import { Steps } from "./Steps";

/** The steps appear with the first item: before that, people are only having a look. */
export function CartSteps({ menu }: { menu: MenuItem[] }) {
  return cartLines(useCart(), menu).length ? <Steps at={0} /> : null;
}
