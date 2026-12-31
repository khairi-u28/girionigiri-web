"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuItem } from "@/types";
import { cartLines, useCart } from "@/lib/cart";
import type { DeliveryDay } from "@/lib/storefront";
import { CheckoutSkeleton } from "./CheckoutSkeleton";
import { OrderForm } from "./OrderForm";

interface CheckoutProps {
  menu: MenuItem[];
  days: DeliveryDay[];
  hasQris: boolean;
}

export function Checkout({ menu, days, hasQris }: CheckoutProps) {
  const router = useRouter();
  const cart = useCart();
  // Sending empties the cart, which must not bring the customer back to the menu.
  const [sent, setSent] = useState(false);
  const lines = cartLines(cart, menu);
  const isEmpty = cart !== null && lines.length === 0 && !sent;

  useEffect(() => {
    if (isEmpty) router.replace("/guest");
  }, [isEmpty, router]);

  // The form reads remembered details from the browser, so it only renders there.
  if (!lines.length) return <CheckoutSkeleton />;
  return <OrderForm lines={lines} days={days} hasQris={hasQris} onSent={() => setSent(true)} />;
}
