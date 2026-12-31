"use client";

import { useState } from "react";
import type { StoreSettings } from "@/types";
import { saveStoreSettings } from "@/app/admin/settings/settings-actions";
import { Save } from "lucide-react";

interface SettingsPanelProps {
  initialSettings: StoreSettings | null;
}

export function SettingsPanel({ initialSettings }: SettingsPanelProps) {
  const [settings, setSettings] = useState<StoreSettings>(
    initialSettings ?? {
      id: 1,
      is_open: true,
      cut_off_time: "21:00",
      daily_quota: 50,
      marquee_text: "Onigiri segar setiap hari!",
      announcement_active: false,
      announcement_title: "",
      announcement_body: "",
      qris_url: "",
    }
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function update<K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-6">
      {/* Feedback */}
      {feedback && (
        <div
          className={`border-3 p-3 font-bold ${
            feedback.type === "success"
              ? "border-giri-black bg-giri-yellow text-giri-black"
              : "border-giri-red bg-giri-white text-giri-red"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ── Store Status ── */}
      <div className="border-3 border-giri-black bg-giri-white shadow-brutal">
        <div className="border-b-3 border-giri-black bg-giri-bg p-4">
          <h3 className="text-lg font-black">
            Status toko
          </h3>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => update("is_open", !settings.is_open)}
              className={`toggle-switch ${settings.is_open ? "active" : ""}`}
              aria-label="Toggle toko buka/tutup"
            />
            <div>
              <p className="font-black">
                {settings.is_open ? "Buka" : "Tutup"}
              </p>
              <p className="text-xs text-giri-mute">
                {settings.is_open
                  ? "Pelanggan dapat memesan"
                  : "Menu terlihat, tapi tidak bisa dipesan"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Cut-off & Quota ── */}
      <div className="border-3 border-giri-black bg-giri-white shadow-brutal">
        <div className="border-b-3 border-giri-black bg-giri-bg p-4">
          <h3 className="text-lg font-black">
            Batas pesan dan kuota
          </h3>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-black text-giri-mute">
              Pesan sebelum pukul (WIB)
            </label>
            <input
              type="time"
              value={settings.cut_off_time}
              onChange={(e) => update("cut_off_time", e.target.value)}
              className="brutal-input w-full border-3 border-giri-black p-2 font-bold transition-shadow"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black text-giri-mute">
              Kuota harian (porsi)
            </label>
            <input
              type="number"
              value={settings.daily_quota}
              onChange={(e) => update("daily_quota", Number(e.target.value))}
              className="brutal-input w-full border-3 border-giri-black p-2 font-bold transition-shadow"
            />
          </div>
        </div>
      </div>

      {/* ── Announcement ── */}
      <div className="border-3 border-giri-black bg-giri-white shadow-brutal">
        <div className="border-b-3 border-giri-black bg-giri-bg p-4">
          <h3 className="text-lg font-black">
            Pengumuman
          </h3>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() =>
                update("announcement_active", !settings.announcement_active)
              }
              className={`toggle-switch ${settings.announcement_active ? "active" : ""}`}
              aria-label="Toggle pengumuman"
            />
            <span className="text-sm font-bold">
              {settings.announcement_active ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <input
            value={settings.announcement_title}
            onChange={(e) => update("announcement_title", e.target.value)}
            className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
            placeholder="Judul pengumuman"
          />
          <textarea
            value={settings.announcement_body}
            onChange={(e) => update("announcement_body", e.target.value)}
            className="brutal-input w-full resize-none border-3 border-giri-black p-2 font-medium transition-shadow"
            placeholder="Isi pengumuman"
            rows={3}
          />
        </div>
      </div>

      {/* ── QRIS ── */}
      <div className="border-3 border-giri-black bg-giri-white shadow-brutal">
        <div className="border-b-3 border-giri-black bg-giri-bg p-4">
          <h3 className="text-lg font-black">QRIS</h3>
        </div>
        <div className="p-4">
          <input
            value={settings.qris_url}
            onChange={(e) => update("qris_url", e.target.value)}
            className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
            placeholder="URL gambar QRIS..."
          />
          {settings.qris_url && (
            <div className="mt-3 border-2 border-giri-black p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.qris_url}
                alt="QRIS Preview"
                className="mx-auto h-40 w-40 object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {/* Save button */}
      <button
        onClick={async () => {
          const result = await saveStoreSettings(settings);
          if (!result.ok)
            setFeedback({ type: "error", text: result.error || "Gagal menyimpan pengaturan." });
          else
            setFeedback({
              type: "success",
              text: "Pengaturan tersimpan.",
            });
        }}
        className="flex w-full items-center justify-center gap-2 border-3 border-giri-black bg-giri-yellow px-6 py-4 text-lg font-black text-giri-black shadow-brutal transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:w-auto"
      >
        <Save size={18} strokeWidth={3} />
        Simpan pengaturan
      </button>
    </div>
  );
}
