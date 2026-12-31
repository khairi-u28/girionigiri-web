import "server-only";
import { stageOf } from "./orders";
import { supabaseAdmin } from "./supabase-admin";

export interface KitchenRow {
  menu_name: string;
  /** Portions to cook now. */
  quantity: number;
  /** Portions of QRIS orders that are not paid yet; not in `quantity`. */
  waiting: number;
}

/** What to cook for a delivery date, and the orders in it that nobody has started. */
export async function getKitchenPlan(date: string): Promise<{ rows: KitchenRow[]; readyIds: string[] }> {
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("id, order_status, payment_method, payment_status, order_items(menu_name, quantity)")
    .eq("delivery_date", date)
    .neq("order_status", "delivered");
  if (error) throw new Error("Kitchen plan could not be loaded", { cause: error });

  const rows = new Map<string, KitchenRow>();
  const readyIds: string[] = [];
  for (const order of data) {
    const stage = stageOf(order);
    if (stage === "cook") readyIds.push(order.id);
    for (const { menu_name, quantity } of order.order_items) {
      const row = rows.get(menu_name) ?? { menu_name, quantity: 0, waiting: 0 };
      row[stage === "check" ? "waiting" : "quantity"] += quantity;
      rows.set(menu_name, row);
    }
  }
  return { rows: [...rows.values()].sort((a, b) => a.menu_name.localeCompare(b.menu_name, "id")), readyIds };
}
