import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession, type Role } from "@/lib/session-token";

export type { Role };

export async function getSession(): Promise<{ role: Role } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  return session ? { role: session.role } : null;
}

/**
 * Call at the top of EVERY admin page, layout and server action.
 * No valid session -> /admin/login. Valid session but role not allowed -> /admin/dashboard.
 */
export async function requireRole(allowed: Role[] = ["owner", "operator"]): Promise<Role> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!allowed.includes(session.role)) redirect("/admin/dashboard");
  return session.role;
}
