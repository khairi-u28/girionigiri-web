import { Cashier } from "@/components/admin/Cashier";
import { requireRole } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function CashierPage() {
  await requireRole();
  const { data, error } = await supabaseAdmin.from("menu_items").select("*").eq("is_active", true).order("category").order("name");
  if (error) throw new Error("Menu could not be loaded", { cause: error });

  return (
    <>
      <h1>Kasir</h1>
      <Cashier menu={data} />
    </>
  );
}
