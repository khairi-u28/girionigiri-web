import Link from "next/link";

export function BackLink() {
  return (
    <Link href="/admin/more" className="link -mb-3 justify-self-start">
      Kembali ke Lainnya
    </Link>
  );
}
