"use client";

import Link from "next/link";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { formatDateIndonesian, formatRupiah } from "@/lib/utils";
import type { OrderWithItems } from "@/types";
import { OrderBill } from "./OrderBill";
import { PageTitle } from "./PageTitle";
import { ReceiptPrint } from "./ReceiptPrint";
import { WhatsAppLink } from "./WhatsAppLink";

type StepState = "ok" | "at" | "";

function sceneOf(order: OrderWithItems, mustPay: boolean) {
  const weekday = formatDateIndonesian(order.delivery_date).split(",")[0];
  if (order.order_status === "delivered") {
    return { title: "Sampai juga!", text: "Selamat sarapan. Perutmu nggak jadi telat.", pose: "produk", red: false };
  }
  if (order.order_status === "processing") {
    return { title: "Dapur lagi ngebut", text: "Onigirimu sedang dikepal.", pose: "panik", red: true };
  }
  if (mustPay) {
    return { title: "Pesanan masuk!", text: "Tinggal bayar supaya bisa dimasak.", pose: "menunjuk", red: false };
  }
  return { title: "Pesanan aman!", text: `Dimasak subuh, diantar ${weekday} pagi.`, pose: "lega", red: false };
}

export function OrderTracker({ order }: { order: OrderWithItems }) {
  useAutoRefresh(20000);

  const isCash = order.payment_method === "cod";
  const isPaid = order.payment_status === "paid";
  const isDelivered = order.order_status === "delivered";
  const isCooking = order.order_status === "processing";
  const mustPay = !isCash && !isPaid;
  const scene = sceneOf(order, mustPay);

  const steps: [string, StepState][] = [
    ["Masuk", isCash && !isPaid && order.order_status === "received" ? "at" : "ok"],
    isPaid ? ["Dibayar", order.order_status === "received" ? "at" : "ok"] : isCash ? ["Bayar nanti", ""] : ["Belum bayar", order.order_status === "received" ? "at" : ""],
    ["Dimasak", isDelivered ? "ok" : isCooking ? "at" : ""],
    ["Sampai", isDelivered ? "at" : ""],
  ];

  return (
    <div className="wrap page">
      <div className="stack">
        <section className={`scene${scene.red ? " red" : ""}`} role="status">
          <PageTitle>{scene.title}</PageTitle>
          <p>{scene.text}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={scene.pose} src={`/brand/mepep-${scene.pose}.svg`} alt="" />
        </section>
        <ol className="track" aria-label="Status pesanan">
          {steps.map(([label, state]) => (
            <li key={label} className={state} aria-current={state === "at" ? "step" : undefined}>
              {label}
            </li>
          ))}
        </ol>
        {mustPay && (
          <Link href={`/guest/order-history/${order.id}/bayar`} className="btn main full">
            Bayar sekarang
          </Link>
        )}
        {isCash && !isPaid && !isDelivered && <p>Siapkan {formatRupiah(order.total_price)} tunai saat onigirinya sampai.</p>}
        {isDelivered && !mustPay && (
          <Link href="/guest" className="btn main full">
            Pesan lagi
          </Link>
        )}
        {!isDelivered && <WhatsAppLink order={order} label="Kabari penjual lewat WhatsApp" className="btn full" />}
      </div>
      <aside aria-label="Pesananmu">
        <OrderBill order={order} />
        <button type="button" onClick={() => window.print()} className="link no-print">
          Cetak struk
        </button>
        <ReceiptPrint order={order} />
      </aside>
    </div>
  );
}
