"use server";

import { revalidatePath } from "next/cache";
import type { OrderWithItems } from "@/types";
import { requireRole } from "@/lib/auth";
import { WALK_IN_NUMBER } from "@/lib/orders";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { calculateOrderTotal, todayWIB } from "@/lib/utils";

/** Records a finished sale: the customer has paid and has the food, so no other screen has to act on it. */
export async function processPosOrder(
  items: { menu_id: string; quantity: number }[],
  paymentMethod: "qris" | "cod",
): Promise<{ order: OrderWithItems } | { error: string }> {
  await requireRole();
  if (!items.length) return { error: "Keranjang kosong." };
  if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) return { error: "Jumlah item tidak valid." };
  const { data: menuItems, error: menuError } = await supabaseAdmin.from("menu_items").select("*").eq("is_active", true);
  if (menuError || !menuItems) return { error: "Gagal memuat menu." };

  if (items.some((item) => !menuItems.some((menu) => menu.id === item.menu_id))) {
    return { error: "Ada menu yang sudah nonaktif. Muat ulang halaman." };
  }

  const total = calculateOrderTotal(items, menuItems);
  const orderResult = await supabaseAdmin
    .from("orders")
    .insert({
      customer_name: "Walk-in Customer",
      whatsapp_number: WALK_IN_NUMBER,
      delivery_type: "cipayung_pickup",
      delivery_date: todayWIB(),
      total_price: total,
      payment_method: paymentMethod,
      payment_status: "paid",
      order_status: "delivered",
      notes: null,
      department: null,
    } as Record<string, unknown>)
    .select()
    .single();

  if (orderResult.error || !orderResult.data) return { error: "Gagal membuat order POS." };

  const orderItems = items
    .map((item) => {
      const menu = menuItems.find((menuItem) => menuItem.id === item.menu_id);
      if (!menu || item.quantity < 1) return null;
      return {
        order_id: orderResult.data.id,
        menu_id: item.menu_id,
        menu_name: menu.name,
        menu_price: menu.price,
        quantity: item.quantity,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const itemResult = await supabaseAdmin.from("order_items").insert(orderItems as Record<string, unknown>[]).select("*");
  if (itemResult.error) {
    await supabaseAdmin.from("orders").delete().eq("id", orderResult.data.id);
    return { error: "Gagal menyimpan item POS." };
  }

  revalidatePath("/admin", "layout");
  return { order: { ...orderResult.data, order_items: itemResult.data ?? [] } };
}

const UNDO_WINDOW_MS = 15 * 60 * 1000;

/** Undoes a sale that was entered by mistake. Only recent direct sales can be removed. */
export async function voidPosOrder(orderId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireRole();
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("id, created_at")
    .eq("id", orderId)
    .eq("whatsapp_number", WALK_IN_NUMBER)
    .maybeSingle();
  if (error) return { ok: false, error: "Penjualan gagal dibatalkan. Coba lagi." };
  if (!order || Date.now() - Date.parse(order.created_at) > UNDO_WINDOW_MS) {
    return { ok: false, error: "Penjualan ini sudah tidak bisa dibatalkan." };
  }

  const items = await supabaseAdmin.from("order_items").delete().eq("order_id", order.id);
  const removed = items.error ? items : await supabaseAdmin.from("orders").delete().eq("id", order.id);
  revalidatePath("/admin", "layout");
  if (removed.error) return { ok: false, error: "Penjualan gagal dibatalkan. Coba lagi." };
  return { ok: true };
}
