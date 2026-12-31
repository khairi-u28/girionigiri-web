"use client";

import { StatusMessage } from "@/components/layout/StatusMessage";

export default function GuestError({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  return (
    <StatusMessage pose="capek" title="Halamannya gagal dimuat" text="Cek koneksimu, lalu coba lagi.">
      <button type="button" className="btn main" onClick={() => unstable_retry()}>
        Coba lagi
      </button>
    </StatusMessage>
  );
}
