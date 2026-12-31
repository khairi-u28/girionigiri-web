"use server";

import { requireRole } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { StoreSettings } from "@/types";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { storeSettingsSchema } from "@/lib/validations";

export async function saveStoreSettings(settings: StoreSettings) {
  await requireRole(["owner"]);
  const parsed = storeSettingsSchema.safeParse(settings);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Settings tidak valid." };

  const { error } = await supabaseAdmin
    .from("store_settings")
    .upsert({ ...parsed.data, id: 1 }, { onConflict: "id" });
  if (error) return { ok: false, error: "Gagal menyimpan settings." };

  revalidatePath("/admin/settings");
  revalidatePath("/guest");
  revalidatePath("/guest/order");
  return { ok: true };
}
