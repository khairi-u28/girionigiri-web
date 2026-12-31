"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { OrderStatus } from "@/types";
import { requireRole } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

/** On success, `ids` are the orders that really changed. */
export type ActionResult = { ok: true; ids: string[] } | { ok: false; error: string };

const STATUSES: OrderStatus[] = ["received", "processing", "delivered"];
const orderIds = z.array(z.uuid()).min(1).max(200);

/**
 * Moves orders one step forward, or one step back to undo. `from` is what the operator saw on screen:
 * orders that someone else already moved are left alone.
 */
export async function moveOrders(ids: string[], from: OrderStatus, to: OrderStatus): Promise<ActionResult> {
  await requireRole();
  const [fromStep, toStep] = [STATUSES.indexOf(from), STATUSES.indexOf(to)];
  if (!orderIds.safeParse(ids).success || fromStep < 0 || toStep < 0 || Math.abs(fromStep - toStep) !== 1) {
    return { ok: false, error: "Perubahan status tidak valid." };
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ order_status: to })
    .in("id", ids)
    .eq("order_status", from)
    .select("id");

  revalidatePath("/admin", "layout");
  if (error) return { ok: false, error: "Status gagal diubah. Coba lagi." };
  if (!data.length) return { ok: false, error: "Status sudah diubah dari perangkat lain." };
  return { ok: true, ids: data.map((order) => order.id) };
}

export async function setOrderPaid(id: string, paid: boolean): Promise<ActionResult> {
  await requireRole();
  if (!orderIds.safeParse([id]).success) return { ok: false, error: "Pesanan tidak valid." };
  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ payment_status: paid ? "paid" : "pending" })
    .eq("id", id)
    .select("id");

  revalidatePath("/admin", "layout");
  if (error || !data.length) return { ok: false, error: "Status bayar gagal diubah. Coba lagi." };
  return { ok: true, ids: [id] };
}
