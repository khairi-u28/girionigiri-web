import "server-only";
import type { MenuItem, OrderWithItems, StoreSettings } from "@/types";
import { supabaseAdmin } from "./supabase-admin";
import { addDaysToDate, getMinDeliveryDate } from "./utils";

export interface DeliveryDay {
  date: string;
  /** Portions that can still be ordered. */
  left: number;
}

const DAYS_SHOWN = 3;

/** Portions already ordered for a delivery date, or null if the database did not answer. */
export async function getBookedQuantity(date: string): Promise<number | null> {
  const { data, error } = await supabaseAdmin
    .from("order_items")
    .select("quantity, orders!inner(delivery_date)")
    .eq("orders.delivery_date", date);
  if (error) return null;
  return data.reduce((sum, item) => sum + item.quantity, 0);
}

/** Everything the menu and checkout need. Throws, so that error.tsx shows instead of an empty menu. */
export async function getStorefront(): Promise<{ settings: StoreSettings; menu: MenuItem[]; days: DeliveryDay[] }> {
  const [settingsResult, menuResult] = await Promise.all([
    supabaseAdmin.from("store_settings").select("*").eq("id", 1).single(),
    supabaseAdmin.from("menu_items").select("*").eq("is_active", true).order("category").order("name"),
  ]);
  if (settingsResult.error || menuResult.error) {
    throw new Error("Store settings or menu could not be loaded", { cause: settingsResult.error ?? menuResult.error });
  }
  const settings: StoreSettings = settingsResult.data;
  const first = getMinDeliveryDate(settings.cut_off_time);
  const days = await Promise.all(
    Array.from({ length: DAYS_SHOWN }, async (_, index) => {
      const date = addDaysToDate(first, index);
      // submitOrder checks the quota again, so an unknown count may show as available here.
      const booked = (await getBookedQuantity(date)) ?? 0;
      return { date, left: Math.max(settings.daily_quota - booked, 0) };
    }),
  );
  return { settings, menu: menuResult.data, days };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An order by its id, or null if there is none. */
export async function getOrder(id: string): Promise<OrderWithItems | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await supabaseAdmin.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (error) throw new Error("Order could not be loaded", { cause: error });
  return data as OrderWithItems | null;
}
