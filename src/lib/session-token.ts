// Edge-safe (used by proxy.ts and server code). No next/headers import here.
import { SignJWT, jwtVerify } from "jose";

export type Role = "owner" | "operator";

export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-giri_session" : "giri_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, refreshed by proxy.ts
export const SESSION_REFRESH_AFTER = 60 * 60 * 24; // re-issue when older than 1 day

function getKey(): Uint8Array | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null; // fail closed
  return new TextEncoder().encode(secret);
}

export async function signSession(role: Role): Promise<string> {
  const key = getKey();
  if (!key) throw new Error("SESSION_SECRET must be set (>= 32 chars)");
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key);
}

export async function verifySession(
  token: string | undefined,
): Promise<{ role: Role; iat: number } | null> {
  const key = getKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (payload.role !== "owner" && payload.role !== "operator") return null;
    return { role: payload.role, iat: payload.iat ?? 0 };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
