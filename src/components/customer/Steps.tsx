import Link from "next/link";

const STEPS = [
  { label: "Pilih menu", href: "/guest" },
  { label: "Isi data", href: "/guest/order" },
  { label: "Bayar", href: null },
];

/** Where the customer is. Earlier steps are links until the order has been sent. */
export function Steps({ at }: { at: 0 | 1 | 2 }) {
  return (
    <nav aria-label="Langkah pemesanan" className="steps-nav">
      <ol className="steps">
        {STEPS.map(({ label, href }, index) => (
          <li key={label} className={index === at ? "at" : index < at ? "ok" : ""} aria-current={index === at ? "step" : undefined}>
            {index < at && at < 2 && href ? <Link href={href}>{label}</Link> : <span>{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
