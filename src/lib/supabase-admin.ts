import "server-only";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  // Fail loudly at runtime rather than silently using the anon key.
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
}

/** Server-only client. Bypasses RLS: only call it after authorization/validation. */
export const supabaseAdmin = createClient(url ?? "http://invalid.local", serviceKey ?? "missing", {
  auth: { persistSession: false, autoRefreshToken: false },
});
