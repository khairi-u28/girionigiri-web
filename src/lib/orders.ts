import type { Order } from "@/types";

/** What still has to happen to an order. Every order is in exactly one stage. */
export type Stage = "check" | "cook" | "deliver" | "collect" | "done";

export function stageOf(order: Pick<Order, "order_status" | "payment_method" | "payment_status">): Stage {
  const isPaid = order.payment_status === "paid";
  if (order.order_status === "delivered") return isPaid ? "done" : "collect";
  if (order.order_status === "processing") return "deliver";
  // Cash is paid on delivery, so only QRIS orders wait for the money.
  return isPaid || order.payment_method === "cod" ? "cook" : "check";
}

/** "Sapi Lada Hitam (Tidak Pedas)" -> { name: "Sapi Lada Hitam", variant: "Biasa" } */
export function splitMenuName(menuName: string): { name: string; variant?: "Biasa" | "Pedas" } {
  const match = /^(.+) \((Tidak Pedas|Pedas)\)$/.exec(menuName);
  if (!match) return { name: menuName };
  return { name: match[1], variant: match[2] === "Pedas" ? "Pedas" : "Biasa" };
}

/** WhatsApp number stored for direct sales, which have no customer to contact. */
export const WALK_IN_NUMBER = "000000000000";
