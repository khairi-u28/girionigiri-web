"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Page heading that starts the page at the top. Next.js keeps the old scroll position below a sticky element. */
export function PageTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}
