import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/utils";

interface BillProps {
  lines: { key: string; label: string; quantity: number; amount: number }[];
  total: number;
  children?: ReactNode;
}

export function Bill({ lines, total, children }: BillProps) {
  return (
    <section className="bill">
      <h2>Pesananmu</h2>
      <dl>
        {lines.map((line) => (
          <div key={line.key}>
            <dt>
              {line.quantity}× {line.label}
            </dt>
            <dd className="whitespace-nowrap">{formatRupiah(line.amount)}</dd>
          </div>
        ))}
        <div className="sum">
          <dt>Total</dt>
          <dd>{formatRupiah(total)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
