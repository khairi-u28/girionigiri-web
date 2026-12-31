import type { ReactNode } from "react";

interface StatusMessageProps {
  pose: "capek" | "kaget";
  title: string;
  text: string;
  children: ReactNode;
}

export function StatusMessage({ pose, title, text, children }: StatusMessageProps) {
  return (
    <div className="wrap grid justify-items-center gap-4 py-12 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/mepep-${pose}.svg`} alt="" width={180} height={177} />
      <h1 className="text-3xl">{title}</h1>
      <p>{text}</p>
      {children}
    </div>
  );
}
