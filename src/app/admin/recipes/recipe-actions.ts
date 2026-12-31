"use server";

import { requireRole } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { Recipe } from "@/types";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { recipeItemSchema } from "@/lib/validations";

export async function listRecipes(menuId: string): Promise<Recipe[]> {
  await requireRole(["owner"]);
  const { data, error } = await supabaseAdmin.from("recipes").select("*").eq("menu_id", menuId).order("id");
  if (error || !data) return [];
  return data;
}

export async function addRecipeItem(menuId: string, inventoryId: string, qtyNeeded: number) {
  await requireRole(["owner"]);
  const parsed = recipeItemSchema.safeParse({
    menu_id: menuId,
    inventory_id: inventoryId,
    qty_needed: qtyNeeded,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data resep tidak valid." };

  const { error } = await supabaseAdmin.from("recipes").insert({
    menu_id: menuId,
    inventory_id: inventoryId,
    qty_needed: qtyNeeded,
  } as Record<string, unknown>);
  if (error) return { ok: false, error: "Gagal menambah resep." };
  revalidatePath("/admin/recipes");
  return { ok: true };
}

export async function deleteRecipeItem(id: string) {
  await requireRole(["owner"]);
  const { error } = await supabaseAdmin.from("recipes").delete().eq("id", id);
  if (error) return { ok: false, error: "Gagal menghapus resep." };
  revalidatePath("/admin/recipes");
  return { ok: true };
}
