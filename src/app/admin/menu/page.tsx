import { requireRole } from "@/lib/auth";
import { BackLink } from "@/components/admin/BackLink";
import { MenuManager } from "@/components/admin/MenuManager";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function MenuPage() {
  await requireRole(["owner"]);
  const { data: menuItems } = await supabaseAdmin
    .from("menu_items")
    .select("*")
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  return (
    <>
      <BackLink />
      <h1>Menu</h1>
      <MenuManager menuItems={menuItems ?? []} />
    </>
  );
}
