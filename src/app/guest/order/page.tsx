import { redirect } from "next/navigation";
import { Checkout } from "@/components/customer/Checkout";
import { Steps } from "@/components/customer/Steps";
import { getStorefront } from "@/lib/storefront";

export default async function OrderPage() {
  const { settings, menu, days } = await getStorefront();
  // The menu page explains why ordering is not possible.
  if (!settings.is_open || days.every((day) => day.left === 0)) redirect("/guest");

  return (
    <>
      <Steps at={1} />
      <Checkout menu={menu} days={days} hasQris={Boolean(settings.qris_url)} />
    </>
  );
}
