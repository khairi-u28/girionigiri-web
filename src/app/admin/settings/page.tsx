import { requireRole } from "@/lib/auth";
import { BackLink } from "@/components/admin/BackLink";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { supabaseAdmin } from "@/lib/supabase-admin";

export default async function SettingsPage() {
  await requireRole(["owner"]);
  const { data } = await supabaseAdmin
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .single();

  return (
    <>
      <BackLink />
      <h1>Pengaturan</h1>
      <SettingsPanel initialSettings={data && { ...data, cut_off_time: data.cut_off_time.slice(0, 5) }} />
    </>
  );
}
