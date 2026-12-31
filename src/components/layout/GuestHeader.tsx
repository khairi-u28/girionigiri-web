/* eslint-disable @next/next/no-img-element -- small SVG files, nothing for next/image to optimise */
import Link from "next/link";

export function GuestHeader() {
  return (
    <header className="top on-dark">
      <div className="wrap">
        <Link href="/guest" className="brand" aria-label="Giri-giri Onigiri, ke halaman menu">
          <img className="stamp" src="/brand/giri-stamp.svg" alt="" width={48} height={48} />
          <img className="word" src="/brand/wordmark.svg" alt="" width={68} height={34} />
        </Link>
      </div>
    </header>
  );
}
