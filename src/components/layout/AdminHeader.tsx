import Link from "next/link";

export function AdminHeader() {
  return (
    <header className="top on-dark no-print">
      <div className="wrap max-w-none!">
        <Link href="/admin/dashboard" className="brand min-h-11">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="word" src="/brand/wordmark.svg" alt="Giri-giri Onigiri" width={68} height={34} />
          <span className="font-black text-white">Admin</span>
        </Link>
      </div>
    </header>
  );
}
