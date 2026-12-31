import { Steps } from "@/components/customer/Steps";
import { CheckoutSkeleton } from "@/components/customer/CheckoutSkeleton";

export default function OrderLoading() {
  return (
    <>
      <Steps at={1} />
      <CheckoutSkeleton />
    </>
  );
}
