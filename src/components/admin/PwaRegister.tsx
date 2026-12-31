"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    navigator.serviceWorker?.register("/admin-sw.js", { scope: "/admin/" }).catch(() => {
      // The admin works without it; only the offline page is lost.
    });
  }, []);
  return null;
}
