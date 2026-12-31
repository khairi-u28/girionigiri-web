import { OrderBoard } from "@/components/admin/OrderBoard";
import { requireRole } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { todayWIB } from "@/lib/utils";

export default async function OrdersPage() {
  await requireRole();
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("*, order_items(*)")
    // Today and later, plus anything older that is still unfinished or unpaid.
    .or(`delivery_date.gte.${todayWIB()},order_status.neq.delivered,payment_status.eq.pending`)
    .order("delivery_date")
    .order("created_at")
    .limit(200);
  if (error) throw new Error("Orders could not be loaded", { cause: error });

  return (
    <>
      <h1>Pesanan</h1>
      <OrderBoard orders={data} />
    </>
  );
}
