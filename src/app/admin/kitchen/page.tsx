import { formatInTimeZone } from "date-fns-tz";
import { KitchenList } from "@/components/admin/KitchenList";
import { requireRole } from "@/lib/auth";
import { TIMEZONE } from "@/lib/constants";
import { getKitchenPlan } from "@/lib/kitchen";
import { addDaysToDate, formatDateIndonesian, todayWIB } from "@/lib/utils";

/** Before noon the kitchen works on today's batch, after that it prepares tomorrow's. */
function defaultDate(today: string): string {
  const hour = Number(formatInTimeZone(new Date(), TIMEZONE, "H"));
  return hour < 12 ? today : addDaysToDate(today, 1);
}

export default async function KitchenPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  await requireRole();
  const { date: requested } = await searchParams;
  const today = todayWIB();
  const isValid = /^\d{4}-\d{2}-\d{2}$/.test(requested ?? "") && !Number.isNaN(Date.parse(requested!));
  const date = isValid ? requested! : defaultDate(today);
  const { rows, readyIds } = await getKitchenPlan(date);

  return (
    <>
      <h1>Masak untuk {formatDateIndonesian(date).replace(/ \d{4}$/, "")}</h1>
      <KitchenList key={date} date={date} today={today} tomorrow={addDaysToDate(today, 1)} rows={rows} readyIds={readyIds} />
    </>
  );
}
