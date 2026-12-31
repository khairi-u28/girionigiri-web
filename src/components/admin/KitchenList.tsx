"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { moveOrders } from "@/app/admin/dashboard/status-actions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import type { KitchenRow } from "@/lib/kitchen";
import { splitMenuName } from "@/lib/orders";
import { UndoToast } from "./UndoToast";

/** Portions ticked off per menu name. Kept on this device only. */
type Ticks = Record<string, number>;
const CHANGED = "giri-ticks";

function useTicks(date: string): [Ticks, (ticks: Ticks) => void] {
  const key = `giri-prep-${date}`;
  const stored = useSyncExternalStore(
    (listener) => {
      window.addEventListener(CHANGED, listener);
      window.addEventListener("storage", listener);
      return () => {
        window.removeEventListener(CHANGED, listener);
        window.removeEventListener("storage", listener);
      };
    },
    () => localStorage.getItem(key) ?? "{}",
    () => "{}",
  );
  let ticks: Ticks = {};
  try {
    ticks = JSON.parse(stored) as Ticks;
  } catch {
    // Unreadable: start with nothing ticked.
  }
  return [
    ticks,
    (next) => {
      for (const old of Object.keys(localStorage)) {
        if (old.startsWith("giri-prep-") && old < key) localStorage.removeItem(old);
      }
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGED));
    },
  ];
}

interface KitchenListProps {
  date: string;
  today: string;
  tomorrow: string;
  rows: KitchenRow[];
  /** Orders in this list that nobody has started. */
  readyIds: string[];
}

export function KitchenList({ date, today, tomorrow, rows, readyIds }: KitchenListProps) {
  useAutoRefresh(20000);
  const router = useRouter();
  const [ticks, setTicks] = useTicks(date);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string; undo?: () => void } | null>(null);

  const toCook = rows.filter((row) => row.quantity > 0);
  const total = toCook.reduce((sum, row) => sum + row.quantity, 0);
  const waiting = rows.reduce((sum, row) => sum + row.waiting, 0);
  const doneCount = toCook.reduce((sum, row) => sum + Math.min(ticks[row.menu_name] ?? 0, row.quantity), 0);

  function start(ids: string[], undoing = false) {
    startTransition(async () => {
      const result = await (undoing
        ? moveOrders(ids, "processing", "received")
        : moveOrders(ids, "received", "processing")
      ).catch(() => ({ ok: false as const, error: "Koneksi terputus. Coba lagi." }));
      if (!result.ok) {
        setError(result.error);
        setToast(null);
        return;
      }
      setError(null);
      setToast({
        key: Date.now(),
        text: undoing ? "Dikembalikan" : `${result.ids.length} pesanan mulai dimasak`,
        undo: undoing ? undefined : () => start(result.ids, true),
      });
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: "Hari ini", value: today },
          { label: "Besok", value: tomorrow },
        ].map((option) => (
          <Link
            key={option.value}
            href={`/admin/kitchen?date=${option.value}`}
            className="chip"
            aria-current={option.value === date ? "date" : undefined}
          >
            {option.label}
          </Link>
        ))}
        <input
          type="date"
          aria-label="Tanggal lain"
          className="chip"
          value={date}
          onChange={(event) => event.target.value && router.push(`/admin/kitchen?date=${event.target.value}`)}
        />
      </div>

      {error && (
        <p role="alert" className="fail">
          {error}
        </p>
      )}

      {total > 0 ? (
        <>
          <p className="text-lg font-bold" role="status">
            {doneCount === total ? `Semua ${total} porsi sudah jadi.` : `${doneCount} dari ${total} porsi sudah jadi.`}
          </p>
          <ul className="prep">
            {toCook.map((row) => {
              const { name, variant } = splitMenuName(row.menu_name);
              const ticked = ticks[row.menu_name] ?? 0;
              const isDone = ticked >= row.quantity;
              return (
                <li key={row.menu_name}>
                  <label>
                    <span className="count">{row.quantity}</span>
                    <span className="what">
                      <b>{name}</b>
                      {variant && <span className={variant === "Pedas" ? "tag hot" : "tag"}>{variant}</span>}
                      {!isDone && ticked > 0 && <span className="tag ok">{row.quantity - ticked} porsi baru</span>}
                    </span>
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => setTicks({ ...ticks, [row.menu_name]: isDone ? 0 : row.quantity })}
                    />
                  </label>
                </li>
              );
            })}
          </ul>
          {readyIds.length > 0 && (
            <div className="grid justify-items-start gap-2">
              <button type="button" className="btn main" disabled={isPending} onClick={() => start(readyIds)}>
                Mulai masak {readyIds.length} pesanan
              </button>
              <p className="text-giri-mute">Pelanggan akan melihat pesanannya sedang dimasak.</p>
            </div>
          )}
        </>
      ) : (
        <section className="bill empty">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mepep-istirahat.svg" alt="" width={1160} height={900} />
          <p>Belum ada yang perlu dimasak untuk tanggal ini.</p>
        </section>
      )}

      {waiting > 0 && (
        <section className="note plain mt-0!">
          <div>
            <h2>{waiting} porsi belum dibayar</h2>
            <p>
              Belum dihitung di atas:{" "}
              {rows
                .filter((row) => row.waiting > 0)
                .map((row) => {
                  const { name, variant } = splitMenuName(row.menu_name);
                  return `${row.waiting}× ${name}${variant === "Pedas" ? " pedas" : ""}`;
                })
                .join(", ")}
              .
            </p>
            <Link href="/admin/dashboard" className="link">
              Cek pembayaran
            </Link>
          </div>
        </section>
      )}

      {toast && <UndoToast key={toast.key} text={toast.text} onUndo={toast.undo} onClose={() => setToast(null)} />}
    </>
  );
}
