import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import { requireRole } from "@/lib/auth";

const OWNER_PAGES = [
  { href: "/admin/menu", title: "Menu", text: "Harga, foto, dan yang sedang dijual" },
  { href: "/admin/settings", title: "Pengaturan", text: "Buka tutup toko, batas pesan, kuota, QRIS" },
  { href: "/admin/inventory", title: "Stok bahan", text: "Bahan baku dan kemasan" },
  { href: "/admin/recipes", title: "Resep", text: "Bahan untuk tiap menu" },
];
const SHARED_PAGES = [{ href: "/guest", title: "Halaman pelanggan", text: "Lihat yang dilihat pembeli" }];

export default async function MorePage() {
  const role = await requireRole();
  const pages = role === "owner" ? [...OWNER_PAGES, ...SHARED_PAGES] : SHARED_PAGES;

  return (
    <>
      <h1>Lainnya</h1>
      <ul className="link-list">
        {pages.map((page) => (
          <li key={page.href}>
            <Link href={page.href}>
              <span>
                <b>{page.title}</b>
                {page.text}
              </span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <form action={logoutAction} className="flex flex-wrap items-center justify-between gap-3">
        <p>Masuk sebagai {role === "owner" ? "pemilik" : "operator"}.</p>
        <button type="submit" className="btn">
          Keluar
        </button>
      </form>
    </>
  );
}
