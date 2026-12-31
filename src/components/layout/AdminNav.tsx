"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, CookingPot, Ellipsis, Store } from "lucide-react";

const TABS = [
  { href: "/admin/dashboard", label: "Pesanan", icon: ClipboardList },
  { href: "/admin/kitchen", label: "Dapur", icon: CookingPot },
  { href: "/admin/pos", label: "Kasir", icon: Store },
  { href: "/admin/more", label: "Lainnya", icon: Ellipsis },
];

/** Tabs at the bottom of a phone, a sidebar on wide screens. */
export function AdminNav() {
  const pathname = usePathname();
  // Menu, settings, stock and recipes are opened from "Lainnya".
  const current = TABS.find((tab) => pathname.startsWith(tab.href)) ?? TABS[3];

  return (
    <nav className="tabs on-dark no-print" aria-label="Menu admin">
      {TABS.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab === current ? "page" : undefined}>
          <tab.icon size={22} strokeWidth={2.5} aria-hidden="true" />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
