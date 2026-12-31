"use client";

import { useState } from "react";

export function CopyAmount({ amount }: { amount: number }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(amount));
    } catch {
      return; // Clipboard blocked: the amount is still on the screen.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button type="button" className="link" onClick={copy}>
      <span aria-live="polite">{copied ? "Tersalin" : "Salin nominal"}</span>
    </button>
  );
}
