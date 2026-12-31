import type { ReactNode } from "react";
import { GuestFooter } from "@/components/layout/GuestFooter";
import { GuestHeader } from "@/components/layout/GuestHeader";

// Store status, menu and cut-off must be live, never baked in at build time.
export const dynamic = "force-dynamic";

export default function GuestLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <GuestHeader />
      <main className="grow">{children}</main>
      <GuestFooter />
    </div>
  );
}
