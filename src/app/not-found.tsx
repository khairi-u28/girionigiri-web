import Link from "next/link";
import { StatusMessage } from "@/components/layout/StatusMessage";

export default function NotFound() {
  return (
    <StatusMessage
      pose="kaget"
      title="Halamannya tidak ada"
      text="Mungkin alamatnya salah ketik. Kalau ini tautan pesananmu, cek lagi pesan aslinya."
    >
      <Link href="/guest" className="btn main">
        Lihat menu
      </Link>
    </StatusMessage>
  );
}
