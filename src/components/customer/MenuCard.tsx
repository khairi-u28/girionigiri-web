"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { MenuItem } from "@/types";
import { changeQuantity, variantsOf, type Cart } from "@/lib/cart";
import { menuImage, menuSound } from "@/lib/menu-images";
import { formatRupiah } from "@/lib/utils";
import { MAX_ITEM_QUANTITY } from "@/lib/validations";

interface MenuCardProps {
  item: MenuItem;
  cart: Cart | null;
  canOrder: boolean;
  wide?: boolean;
}

export function MenuCard({ item, cart, canOrder, wide = false }: MenuCardProps) {
  const variants = variantsOf(item).map((option) => ({
    ...option,
    quantity: cart?.[`${item.id}:${option.variant}`] ?? 0,
  }));
  const chosen = canOrder && variants.some((option) => option.quantity > 0);
  const sound = menuSound(item.name);

  // Adding the first or removing the last one swaps the buttons, so move the focus along.
  const actions = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    actions.current?.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  }, [chosen]);

  return (
    <li className={`card${wide ? " wide" : ""}${chosen ? " on" : ""}`}>
      <div className="photo">
        <Image
          src={menuImage(item)}
          alt=""
          fill
          preload={wide}
          sizes={wide ? "(min-width: 940px) 380px, 100vw" : "(min-width: 640px) 33vw, 50vw"}
        />
        {sound && (
          <span className="sfx" aria-hidden="true">
            {sound}
          </span>
        )}
      </div>
      <div className="body">
        <div className="text">
          <h3>{item.name}</h3>
          {item.description && <p>{item.description}</p>}
        </div>
        <div ref={actions} className={`act${chosen && variants.length > 1 ? " variants" : ""}`}>
          <span className="price">{formatRupiah(item.price)}</span>
          {chosen ? (
            variants.map(({ variant, label, quantity }, index) => {
              const name = label ? `${item.name} ${label.toLowerCase()}` : item.name;
              return (
                <div key={variant} className="qty">
                  <button
                    type="button"
                    aria-label={`Kurangi ${name}`}
                    disabled={quantity === 0}
                    onClick={() => {
                      moveFocus.current = variants.reduce((sum, option) => sum + option.quantity, 0) === 1;
                      changeQuantity(item.id, variant, -1);
                    }}
                  >
                    −
                  </button>
                  <output>
                    {label && <small>{label}</small>}
                    <b key={quantity}>{quantity}</b>
                  </output>
                  <button
                    type="button"
                    aria-label={`Tambah ${name}`}
                    data-focus={index === 0 ? "" : undefined}
                    disabled={quantity >= MAX_ITEM_QUANTITY}
                    onClick={() => changeQuantity(item.id, variant, 1)}
                  >
                    +
                  </button>
                </div>
              );
            })
          ) : (
            <button
              type="button"
              className="btn"
              data-focus=""
              aria-label={canOrder ? `Tambah ${item.name}` : `${item.name} belum bisa dipesan`}
              disabled={!canOrder}
              onClick={() => {
                moveFocus.current = true;
                changeQuantity(item.id, variants[0].variant, 1);
              }}
            >
              {canOrder ? "Tambah" : "Belum bisa"}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
