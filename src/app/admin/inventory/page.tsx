import { requireRole } from "@/lib/auth";
import { BackLink } from "@/components/admin/BackLink";
import { InventoryTable } from "@/components/admin/InventoryTable";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function InventoryPage() {
  await requireRole(["owner"]);
  const { data } = await supabaseAdmin
    .from("inventory_items")
    .select("*")
    .order("updated_at", { ascending: false });

  return (
    <>
      <BackLink />
      <h1>Stok bahan</h1>
      <InventoryTable items={data ?? []} />
    </>
  );
}
