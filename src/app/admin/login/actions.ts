"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/session-token";

function safeEqual(a: string, b: string | undefined): boolean {
  if (!b) return false; // env var missing -> fail closed
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function loginAction(
  _prevState: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const key = `login:${ip}`;

  const limit = rateLimit(key, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    const minutes = Math.ceil(limit.retryAfterSec / 60);
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.` };
  }

  const password = String(formData.get("password") ?? "");
  const ownerOk = safeEqual(password, process.env.OWNER_PASSWORD);
  const operatorOk = safeEqual(password, process.env.OPERATOR_PASSWORD);

  if (!ownerOk && !operatorOk) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Password salah." };
  }

  let token: string;
  try {
    token = await signSession(ownerOk ? "owner" : "operator");
  } catch {
    return { error: "Server belum dikonfigurasi (SESSION_SECRET). Hubungi pemilik." };
  }

  clearRateLimit(key);
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());
  redirect("/admin/dashboard");
}
