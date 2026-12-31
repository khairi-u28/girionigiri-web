import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { addDays, parseISO, format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { formatInTimeZone } from "date-fns-tz";
import type { MenuItem } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Currency ────────────────────────────────────────────────────────────────

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── Date helpers ─────────────────────────────────────────────────────────────

const WIB = "Asia/Jakarta";

/** Today's calendar date in WIB as "yyyy-MM-dd". Never use toISOString() for this (it is UTC). */
export function todayWIB(now: Date = new Date()): string {
  return formatInTimeZone(now, WIB, "yyyy-MM-dd");
}

/** Adds days to a "yyyy-MM-dd" calendar date. */
export function addDaysToDate(date: string, days: number): string {
  return format(addDays(parseISO(date), days), "yyyy-MM-dd");
}

/**
 * Earliest delivery date ("yyyy-MM-dd"): tomorrow up to the cut-off, the day after once it has passed.
 *
 * @param cutOffTime - "HH:MM" or "HH:MM:SS" (Postgres TIME) from store settings
 */
export function getMinDeliveryDate(cutOffTime: string, now: Date = new Date()): string {
  const cutOff = `${cutOffTime}:00`.slice(0, 8);
  const isPastCutOff = formatInTimeZone(now, WIB, "HH:mm:ss") > cutOff;
  return addDaysToDate(todayWIB(now), isPastCutOff ? 2 : 1);
}

/** "0812-3456 7890" / "+62812…" / "62812…" -> "62812…" */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

/**
 * Formats an ISO date string as a long Indonesian date.
 * e.g. "Senin, 27 Januari 2025"
 */
export function formatDateIndonesian(dateStr: string): string {
  return format(parseISO(dateStr), "EEEE, d MMMM yyyy", { locale: localeId });
}

/** "besok pagi", "lusa pagi" or "Senin pagi" for a "yyyy-MM-dd" delivery date. */
export function relativeMorning(date: string, now: Date = new Date()): string {
  const today = todayWIB(now);
  if (date === addDaysToDate(today, 1)) return "besok pagi";
  if (date === addDaysToDate(today, 2)) return "lusa pagi";
  return `${format(parseISO(date), "EEEE", { locale: localeId })} pagi`;
}

/** How long people can still order for the earliest delivery date. Counts down in the last three hours. */
export function deadlineText(cutOffTime: string, now: Date = new Date()): string {
  const [hour, minute] = cutOffTime.split(":").map(Number);
  const [nowHour, nowMinute] = formatInTimeZone(now, WIB, "HH:mm").split(":").map(Number);
  const left = hour * 60 + minute - (nowHour * 60 + nowMinute);
  const clock = cutOffTime.slice(0, 5).replace(":", ".");
  if (left <= 0) return `Pesan sebelum besok pukul ${clock}`;
  if (left > 180) return `Pesan sebelum pukul ${clock}`;
  if (left < 60) return `Tinggal ${left} menit lagi`;
  return `Tinggal ${Math.floor(left / 60)} jam${left % 60 ? ` ${left % 60} menit` : ""} lagi`;
}

// ── Order total ──────────────────────────────────────────────────────────────

interface OrderFormItem {
  menu_id: string;
  quantity: number;
  variant?: string;
}

export function calculateOrderTotal(
  items: OrderFormItem[],
  menuItems: MenuItem[],
): number {
  return items.reduce((sum, item) => {
    const menu = menuItems.find((m) => m.id === item.menu_id);
    return sum + (menu?.price ?? 0) * item.quantity;
  }, 0);
}
