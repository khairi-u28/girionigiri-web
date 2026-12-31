"use server";

import { revalidatePath } from "next/cache";
import type { OrderWithItems } from "@/types";
import { orderFormSchema, type OrderFormInput } from "@/lib/validations";
import { calculateOrderTotal, getMinDeliveryDate, normalizePhone } from "@/lib/utils";
import { getBookedQuantity } from "@/lib/storefront";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function submitOrder(values: OrderFormInput): Promise<{ order: OrderWithItems } | { error: string }> {
  const parsed = orderFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data pesanan belum lengkap." };
  }

  const [{ data: settings }, { data: menuItems }] = await Promise.all([
    supabaseAdmin.from("store_settings").select("*").eq("id", 1).single(),
    supabaseAdmin.from("menu_items").select("*").eq("is_active", true),
  ]);

  if (!settings) return { error: "Pengaturan toko belum tersedia." };
  if (!menuItems) return { error: "Menu belum tersedia." };

  if (!settings.is_open) return { error: "Toko sedang tutup. Coba lagi nanti ya." };

  const deliveryDate = parsed.data.delivery_date;
  if (deliveryDate < getMinDeliveryDate(settings.cut_off_time)) {
    return { error: "Tanggal kirim itu sudah lewat batas PO. Pilih tanggal berikutnya." };
  }
  const currentQuantity = await getBookedQuantity(deliveryDate);
  if (currentQuantity === null) return { error: "Gagal cek kuota harian. Coba sekali lagi." };

  const selectedQuantity = parsed.data.items.reduce((sum, item) => sum + item.quantity, 0);
  if (currentQuantity + selectedQuantity > settings.daily_quota) {
    return { error: "Kuota tanggal itu tidak cukup. Kurangi jumlah atau pilih tanggal lain." };
  }

  const selectedItems = parsed.data.items.filter((item) => item.quantity > 0);
  if (!selectedItems.length) return { error: "Silakan pilih minimal 1 menu." };
  if (selectedItems.some((item) => !menuItems.some((menu) => menu.id === item.menu_id))) {
    return { error: "Ada menu yang sudah tidak tersedia. Muat ulang halaman, lalu pilih lagi." };
  }
  const total = calculateOrderTotal(selectedItems, menuItems);
  if (total <= 0) return { error: "Total pesanan tidak valid." };
  const insertOrder = await supabaseAdmin
    .from("orders")
    .insert({
      customer_name: parsed.data.customer_name,
      whatsapp_number: normalizePhone(parsed.data.whatsapp_number),
      delivery_type: parsed.data.delivery_type,
      department: parsed.data.department || null,
      delivery_date: deliveryDate,
      payment_method: parsed.data.payment_method,
      notes: parsed.data.notes || null,
      payment_status: "pending",
      order_status: "received",
      total_price: total,
    } as Record<string, unknown>)
    .select()
    .single();
  if (insertOrder.error || !insertOrder.data) return { error: "Gagal menyimpan order." };

  const itemPayload = selectedItems
    .map((item) => {
      const menu = menuItems.find((menuItem) => menuItem.id === item.menu_id);
      if (!menu) return null;
      return {
        order_id: insertOrder.data.id,
        menu_id: menu.id,
        menu_name: item.variant === "pedas" ? `${menu.name} (Pedas)` : item.variant === "tidak" ? `${menu.name} (Tidak Pedas)` : menu.name,
        menu_price: menu.price,
        quantity: item.quantity,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const insertItems = await supabaseAdmin.from("order_items").insert(itemPayload as Record<string, unknown>[]).select("*");
  if (insertItems.error) {
    await supabaseAdmin.from("orders").delete().eq("id", insertOrder.data.id);
    return { error: "Pesanan gagal disimpan. Coba sekali lagi." };
  }

  const order: OrderWithItems = {
    ...insertOrder.data,
    order_items: insertItems.data ?? [],
  };

  revalidatePath("/guest");
  revalidatePath("/guest/order");
  return { order };
}
