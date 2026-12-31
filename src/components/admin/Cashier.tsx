"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Minus } from "lucide-react";
import type { MenuItem, OrderWithItems, PaymentMethod } from "@/types";
import { processPosOrder, voidPosOrder } from "@/app/admin/pos/pos-actions";
import { ReceiptPrint } from "@/components/customer/ReceiptPrint";
import { menuImage } from "@/lib/menu-images";
import { formatRupiah } from "@/lib/utils";
import { MAX_ITEM_QUANTITY } from "@/lib/validations";

type Quantities = Record<string, number>;

export function Cashier({ menu }: { menu: MenuItem[] }) {
  const [quantities, setQuantities] = useState<Quantities>({});
  const [sale, setSale] = useState<{ order: OrderWithItems; quantities: Quantities } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A ref, because a fast second tap can arrive before React disables the button.
  const lock = useRef(false);

  const items = menu.filter((item) => quantities[item.id] > 0);
  const count = items.reduce((sum, item) => sum + quantities[item.id], 0);
  const total = items.reduce((sum, item) => sum + quantities[item.id] * item.price, 0);

  function change(id: string, by: 1 | -1) {
    setSale(null);
    setError(null);
    setQuantities((previous) => ({
      ...previous,
      [id]: Math.min(Math.max((previous[id] ?? 0) + by, 0), MAX_ITEM_QUANTITY),
    }));
  }

  async function guarded(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch {
      setError("Koneksi terputus. Cek Pesanan, tahap Selesai, sebelum mencoba lagi.");
    }
    lock.current = false;
    setBusy(false);
  }

  const sell = (method: PaymentMethod) =>
    guarded(async () => {
      const result = await processPosOrder(
        items.map((item) => ({ menu_id: item.id, quantity: quantities[item.id] })),
        method,
      );
      if ("error" in result) return setError(result.error);
      setSale({ order: result.order, quantities });
      setQuantities({});
    });

  const undo = (last: NonNullable<typeof sale>) =>
    guarded(async () => {
      const result = await voidPosOrder(last.order.id);
      if (!result.ok) return setError(result.error);
      setQuantities(last.quantities);
      setSale(null);
    });

  return (
    <>
      <ul className="tiles">
        {menu.map((item) => {
          const quantity = quantities[item.id] ?? 0;
          return (
            <li key={item.id} className={quantity ? "on" : ""}>
              <button type="button" onClick={() => change(item.id, 1)} disabled={busy} aria-label={`Tambah ${item.name}`}>
                <span className="photo">
                  <Image src={menuImage(item)} alt="" fill sizes="(min-width: 940px) 260px, 50vw" />
                  {quantity > 0 && <b key={quantity}>{quantity}</b>}
                </span>
                <span className="text">
                  <strong>{item.name}</strong>
                  {formatRupiah(item.price)}
                </span>
              </button>
              {quantity > 0 && (
                <button type="button" className="minus" onClick={() => change(item.id, -1)} disabled={busy} aria-label={`Kurangi ${item.name}`}>
                  <Minus size={22} strokeWidth={3} aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {(count > 0 || sale || error) && (
        <div className="till on-dark">
          {error && (
            <p role="alert" className="w-full font-black text-giri-yellow">
              {error}
            </p>
          )}
          {count > 0 ? (
            <>
              <p>
                <small>{count} item</small>
                <strong>{formatRupiah(total)}</strong>
              </p>
              <div className="flex gap-2">
                <button type="button" className="btn main" disabled={busy} onClick={() => sell("cod")}>
                  Tunai
                </button>
                <button type="button" className="btn main" disabled={busy} onClick={() => sell("qris")}>
                  QRIS
                </button>
              </div>
            </>
          ) : (
            sale && (
              <>
                <p role="status">
                  <small>Terjual, {sale.order.payment_method === "qris" ? "QRIS" : "tunai"}</small>
                  <strong>{formatRupiah(sale.order.total_price)}</strong>
                </p>
                <div className="flex gap-2">
                  <button type="button" className="btn" disabled={busy} onClick={() => undo(sale)}>
                    Urungkan
                  </button>
                  <button type="button" className="btn" onClick={() => window.print()}>
                    Struk
                  </button>
                </div>
                <ReceiptPrint order={sale.order} />
              </>
            )
          )}
        </div>
      )}
    </>
  );
}
