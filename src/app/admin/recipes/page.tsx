import { requireRole } from "@/lib/auth";
import { BackLink } from "@/components/admin/BackLink";
import { RecipeManager } from "@/components/admin/RecipeManager";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function RecipesPage() {
  await requireRole(["owner"]);
  const [menuResult, inventoryResult] = await Promise.all([
    supabaseAdmin.from("menu_items").select("*").order("name"),
    supabaseAdmin.from("inventory_items").select("*").order("name"),
  ]);

  return (
    <>
      <BackLink />
      <h1>Resep</h1>
      <RecipeManager
        menuItems={menuResult.data ?? []}
        inventoryItems={inventoryResult.data ?? []}
      />
    </>
  );
}
