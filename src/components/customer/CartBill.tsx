import type { ReactNode } from "react";
import { summarize, type CartLine } from "@/lib/cart";
import { Bill } from "./Bill";

export function CartBill({ lines, children }: { lines: CartLine[]; children?: ReactNode }) {
  return (
    <Bill
      total={summarize(lines).total}
      lines={lines.map((line) => ({
        key: `${line.item.id}:${line.variant}`,
        label: line.label,
        quantity: line.quantity,
        amount: line.quantity * line.item.price,
      }))}
    >
      {children}
    </Bill>
  );
}
