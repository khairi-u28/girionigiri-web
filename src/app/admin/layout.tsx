import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegister } from "@/components/admin/PwaRegister";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AdminNav } from "@/components/layout/AdminNav";
import { getSession } from "@/lib/auth";

// The manifest and service worker live in /public, outside /admin/, because proxy.ts redirects
// everything under /admin/ to the login page when there is no session.
export const metadata: Metadata = {
  title: "Giri-giri Admin",
  manifest: "/admin.webmanifest",
  icons: { apple: "/icons/admin-180.png" },
  appleWebApp: { capable: true, title: "Giri Admin" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#D4200F" };

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Login page also renders inside this layout; render it bare when there is no session.
  // Every protected page/action calls requireRole() itself.
  const session = await getSession();
  if (!session) return (
      <div className="min-h-screen bg-giri-white">
        <PwaRegister />
        {children}
      </div>
    );

  return (
    <div className="admin">
      <PwaRegister />
      <AdminHeader />
      <AdminNav />
      <main className="wrap">{children}</main>
    </div>
  );
}
