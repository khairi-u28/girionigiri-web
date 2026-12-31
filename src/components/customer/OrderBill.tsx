import type { OrderWithItems } from "@/types";
import { formatDateIndonesian } from "@/lib/utils";
import { Bill } from "./Bill";

export function OrderBill({ order }: { order: OrderWithItems }) {
  const place = order.delivery_type === "auto2000" ? order.department : order.notes;
  return (
    <Bill
      total={order.total_price}
      lines={order.order_items.map((item) => ({
        key: item.id,
        // The kitchen's name for the mild variant; the menu calls it "Biasa".
        label: item.menu_name.replace("(Tidak Pedas)", "(Biasa)"),
        quantity: item.quantity,
        amount: item.quantity * item.menu_price,
      }))}
    >
      <dl className="mt-3 border-t-3 border-black pt-2">
        <div>
          <dt>Untuk</dt>
          <dd>{order.customer_name}</dd>
        </div>
        <div>
          <dt>Diantar</dt>
          <dd>{formatDateIndonesian(order.delivery_date)}</dd>
        </div>
        {place && (
          <div>
            <dt>Ke</dt>
            <dd>{place}</dd>
          </div>
        )}
        <div>
          <dt>Nomor</dt>
          <dd>{order.id.slice(-8).toUpperCase()}</dd>
        </div>
      </dl>
    </Bill>
  );
}
