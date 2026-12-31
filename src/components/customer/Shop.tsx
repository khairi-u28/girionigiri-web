"use client";

import Link from "next/link";
import type { MenuItem } from "@/types";
import { cartLines, summarize, useCart } from "@/lib/cart";
import { formatRupiah } from "@/lib/utils";
import { CartBill } from "./CartBill";
import { MenuCard } from "./MenuCard";

/** The menu is the order form: every card adds straight to the cart. */
export function Shop({ menu, canOrder }: { menu: MenuItem[]; canOrder: boolean }) {
  const cart = useCart();
  const lines = canOrder ? cartLines(cart, menu) : [];
  const { count, total } = summarize(lines);

  const onigiri = menu.filter((item) => item.category === "onigiri");
  const extras = menu.filter((item) => item.category !== "onigiri");
  const featured = onigiri.find((item) => item.is_highlighted) ?? onigiri[0];
  const ordered = featured ? [featured, ...onigiri.filter((item) => item !== featured)] : [];

  return (
    <div className="wrap">
      <div className="shop">
        <div>
          {menu.length === 0 && <p>Menunya sedang disiapkan. Coba lihat lagi nanti.</p>}
          {ordered.length > 0 && (
            <section>
              <h2>Onigiri</h2>
              <ul className="menu-grid">
                {ordered.map((item) => (
                  <MenuCard key={item.id} item={item} cart={cart} canOrder={canOrder} wide={item === featured} />
                ))}
              </ul>
            </section>
          )}
          {extras.length > 0 && (
            <section>
              <h2>Teman onigiri</h2>
              <ul className="menu-grid extras">
                {extras.map((item) => (
                  <MenuCard key={item.id} item={item} cart={cart} canOrder={canOrder} />
                ))}
              </ul>
            </section>
          )}
        </div>

        {canOrder && (
          <aside className="side" aria-label="Pesananmu">
            {count > 0 ? (
              <CartBill lines={lines}>
                <Link href="/guest/order" className="btn main full">
                  Lanjut isi data
                </Link>
              </CartBill>
            ) : (
              <section className="bill empty">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/mepep-menunjuk.svg" alt="" width={1190} height={880} />
                <p>Pilih satu onigiri dulu, nanti pesananmu muncul di sini.</p>
              </section>
            )}
          </aside>
        )}
      </div>

      {canOrder && (
        <div className={`bar on-dark${count > 0 ? " in" : ""}`}>
          <p>
            <small>{count} item</small>
            <strong>{formatRupiah(total)}</strong>
          </p>
          <Link href="/guest/order" className="btn main">
            Lanjut isi data
          </Link>
        </div>
      )}
      <p role="status" className="sr-only">
        {count > 0 ? `${count} item, total ${formatRupiah(total)}` : ""}
      </p>
    </div>
  );
}
