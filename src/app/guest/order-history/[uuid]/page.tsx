import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderTracker } from "@/components/customer/OrderTracker";
import { getOrder } from "@/lib/storefront";

export const metadata: Metadata = { title: "Status pesanan | Giri-giri Onigiri", robots: { index: false } };

export default async function OrderHistoryPage({ params }: { params: Promise<{ uuid: string }> }) {
  const { uuid } = await params;
  const order = await getOrder(uuid);
  if (!order) notFound();
  return <OrderTracker order={order} />;
}
