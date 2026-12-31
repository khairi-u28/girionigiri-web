import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyAmount } from "@/components/customer/CopyAmount";
import { OrderBill } from "@/components/customer/OrderBill";
import { PageTitle } from "@/components/customer/PageTitle";
import { Steps } from "@/components/customer/Steps";
import { WhatsAppLink } from "@/components/customer/WhatsAppLink";
import { getOrder } from "@/lib/storefront";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatRupiah } from "@/lib/utils";

export const metadata: Metadata = { title: "Bayar | Giri-giri Onigiri", robots: { index: false } };

export default async function PaymentPage({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  const [order, { data: settings }] = await Promise.all([
    getOrder(uuid),
    supabaseAdmin.from("store_settings").select("qris_url").eq("id", 1).single(),
  ]);
  if (!order) notFound();
  const statusUrl = `/guest/order-history/${order.id}`;
  if (order.payment_method === "cod" || order.payment_status === "paid") redirect(statusUrl);

  return (
    <>
      <Steps at={2} />
      <div className="wrap page">
        <PageTitle>Tinggal bayar, beres</PageTitle>
        <div className="stack">
          <section className="qr">
            <p>Bayar persis</p>
            <strong>{formatRupiah(order.total_price)}</strong>
            <CopyAmount amount={order.total_price} />
            {settings?.qris_url ? (
              <>
                <Image src={settings.qris_url} alt="Kode QRIS Giri-giri Onigiri" width={560} height={560} />
                <p>Pindai dengan m-banking atau e-wallet.</p>
                <a className="link" href={settings.qris_url} target="_blank" rel="noopener noreferrer">
                  Buka gambar QRIS untuk disimpan
                </a>
              </>
            ) : (
              <p>Kode QRIS belum tersedia. Tanya penjual lewat WhatsApp, ya.</p>
            )}
          </section>
          <WhatsAppLink order={order} label="Kirim bukti lewat WhatsApp" className="btn main full" />
          <Link href={statusUrl} className="link justify-self-center">
            Lihat status pesanan
          </Link>
        </div>
        <aside aria-label="Pesananmu">
          <OrderBill order={order} />
        </aside>
      </div>
    </>
  );
}
