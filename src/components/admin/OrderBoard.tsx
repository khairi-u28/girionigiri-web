"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { OrderStatus, OrderWithItems } from "@/types";
import { moveOrders, setOrderPaid, type ActionResult } from "@/app/admin/dashboard/status-actions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { splitMenuName, stageOf, WALK_IN_NUMBER, type Stage } from "@/lib/orders";
import { formatDateIndonesian, formatRupiah } from "@/lib/utils";
import { generateWhatsAppLink } from "@/lib/whatsapp";
import { UndoToast } from "./UndoToast";

const STAGES: { id: Stage; label: string; empty: string }[] = [
  { id: "check", label: "Cek bayar", empty: "Tidak ada pembayaran yang perlu dicek." },
  { id: "cook", label: "Masak", empty: "Tidak ada pesanan yang menunggu dimasak." },
  { id: "deliver", label: "Antar", empty: "Tidak ada pesanan yang perlu diantar." },
  { id: "collect", label: "Tagih", empty: "Semua yang sudah sampai sudah dibayar." },
  { id: "done", label: "Selesai", empty: "Belum ada pesanan yang selesai hari ini." },
];

type Action = {
  label: string;
  done: string;
  run: () => Promise<ActionResult>;
  undo: () => Promise<ActionResult>;
};

const move = (id: string, from: OrderStatus, to: OrderStatus) => ({
  run: () => moveOrders([id], from, to),
  undo: () => moveOrders([id], to, from),
});
const pay = (id: string, paid: boolean) => ({
  run: () => setOrderPaid(id, paid),
  undo: () => setOrderPaid(id, !paid),
});

/** One main action per stage; corrections and exceptions go under "Ubah". */
function actionsFor(order: OrderWithItems): { main?: Action; other: Action[] } {
  const { id, customer_name: name } = order;
  const paid: Action = { label: "Uang sudah masuk", done: `${name} lunas`, ...pay(id, true) };
  const unpaid: Action = { label: "Batalkan lunas", done: `${name} belum lunas`, ...pay(id, false) };
  const payment = order.payment_status === "paid" ? unpaid : paid;
  const cook: Action = { label: "Mulai masak", done: `${name} mulai dimasak`, ...move(id, "received", "processing") };
  const arrive: Action = { label: "Sudah sampai", done: `${name} sudah sampai`, ...move(id, "processing", "delivered") };
  const uncook: Action = { label: "Belum dimasak", done: `${name} kembali ke Masak`, ...move(id, "processing", "received") };
  const unarrive: Action = { label: "Belum sampai", done: `${name} kembali ke Antar`, ...move(id, "delivered", "processing") };

  switch (stageOf(order)) {
    case "check":
      return { main: paid, other: [{ ...cook, label: "Masak tanpa menunggu bayar" }] };
    case "cook":
      return { main: cook, other: [payment] };
    case "deliver":
      return { main: arrive, other: [payment, uncook] };
    case "collect":
      return { main: paid, other: [unarrive] };
    case "done":
      return { other: [payment, unarrive] };
  }
}

function placeOf(order: OrderWithItems): string {
  if (order.whatsapp_number === WALK_IN_NUMBER) return "Penjualan langsung";
  return [order.department, order.notes].filter(Boolean).join(", ") || "Ambil sendiri";
}

interface OrderCardProps {
  order: OrderWithItems;
  busy: boolean;
  onAct: (action: Action) => void;
}

function OrderCard({ order, busy, onAct }: OrderCardProps) {
  const { main, other } = actionsFor(order);
  const stage = stageOf(order);
  const isPaid = order.payment_status === "paid";
  const method = order.payment_method === "qris" ? "QRIS" : "Tunai";

  return (
    <li className={`order${busy ? " busy" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="wrap-anywhere text-lg">{order.customer_name}</h3>
          <p className="wrap-anywhere text-giri-mute">{placeOf(order)}</p>
        </div>
        <span className={`tag${isPaid ? " ok" : ""}`}>{isPaid ? "Lunas" : `${method}, belum bayar`}</span>
      </div>

      <ul className="font-bold">
        {order.order_items.map((item) => {
          const { name, variant } = splitMenuName(item.menu_name);
          return (
            <li key={item.id}>
              {item.quantity}× {name}
              {variant === "Pedas" && ", pedas"}
            </li>
          );
        })}
      </ul>

      <p className="flex items-baseline justify-between gap-3">
        <span className="text-giri-mute">
          {stage === "check" ? "Cari nominal ini di QRIS" : stage === "collect" ? "Tagih" : `Total, ${method}`}
        </span>
        <strong className="amount">{formatRupiah(order.total_price)}</strong>
      </p>

      <div className="mt-auto grid gap-1">
        {main && (
          <button type="button" className="btn main full" disabled={busy} onClick={() => onAct(main)}>
            {main.label}
          </button>
        )}
        <details>
          <summary className="link">Ubah atau hubungi</summary>
          <div className="flex flex-wrap gap-x-5">
            {order.whatsapp_number !== WALK_IN_NUMBER && (
              <a
                className="link"
                href={generateWhatsAppLink(order.whatsapp_number, `Halo ${order.customer_name}, `)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat WhatsApp
              </a>
            )}
            <Link className="link" href={`/guest/order-history/${order.id}`} target="_blank">
              Halaman status dan struk
            </Link>
            {other.map((action) => (
              <button key={action.label} type="button" className="link" disabled={busy} onClick={() => onAct(action)}>
                {action.label}
              </button>
            ))}
          </div>
        </details>
      </div>
    </li>
  );
}

export function OrderBoard({ orders }: { orders: OrderWithItems[] }) {
  useAutoRefresh(15000);
  const inStage = (id: Stage) => orders.filter((order) => stageOf(order) === id);
  // Open on the first stage that has work, and stay there while orders move on.
  const [stage, setStage] = useState<Stage>(() => STAGES.find(({ id }) => inStage(id).length)?.id ?? "check");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string; undo?: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // The server action refreshes the page, so the new `orders` arrive before the transition ends.
  function send(id: string, request: () => Promise<ActionResult>, text: string, undo?: () => void) {
    setBusyId(id);
    startTransition(async () => {
      const result = await request().catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }));
      setError(result.ok ? null : result.error);
      setToast(result.ok ? { key: Date.now(), text, undo } : null);
    });
  }

  const act = (order: OrderWithItems, action: Action) =>
    send(order.id, action.run, action.done, () => send(order.id, action.undo, `${order.customer_name} dikembalikan`));

  const current = STAGES.find(({ id }) => id === stage)!;
  const shown = inStage(stage);
  const dates = [...new Set(shown.map((order) => order.delivery_date))];
  const next = STAGES.find(({ id }) => id !== "done" && inStage(id).length);

  return (
    <>
      <div className="stages" role="group" aria-label="Tahap pesanan">
        {STAGES.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={id === stage} onClick={() => setStage(id)}>
            <b>{inStage(id).length}</b>
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="fail">
          {error}
        </p>
      )}

      {shown.length === 0 ? (
        <section className="bill empty">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mepep-istirahat.svg" alt="" width={1160} height={900} />
          <p>{current.empty}</p>
          {next && (
            <button type="button" className="btn" onClick={() => setStage(next.id)}>
              Buka {next.label}
            </button>
          )}
        </section>
      ) : (
        dates.map((date) => {
          const group = shown.filter((order) => order.delivery_date === date);
          return (
            <section key={date} className="grid gap-3">
              <h2 className="text-xl">{formatDateIndonesian(date).replace(/ \d{4}$/, "")}</h2>
              <ul className="orders">
                {group.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    busy={isPending && busyId === order.id}
                    onAct={(action) => act(order, action)}
                  />
                ))}
              </ul>
            </section>
          );
        })
      )}

      {toast && <UndoToast key={toast.key} text={toast.text} onUndo={toast.undo} onClose={() => setToast(null)} />}
    </>
  );
}
