"use client";

import Image from "next/image";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { MenuItem } from "@/types";
import { menuImage } from "@/lib/menu-images";
import { formatRupiah } from "@/lib/utils";
import {
  deleteMenuItem,
  toggleMenuItemActive,
  toggleMenuItemHighlighted,
  upsertMenuItem,
} from "@/app/admin/menu/menu-actions";

interface MenuManagerProps {
  menuItems: MenuItem[];
}

type FeedbackState = {
  type: "success" | "error";
  text: string;
};

const categoryLabels: Record<NonNullable<MenuItem["category"]>, string> = {
  onigiri: "Onigiri",
  side_dish: "Camilan",
  drink: "Minuman",
};

export function MenuManager({ menuItems }: MenuManagerProps) {
  const [items, setItems] = useState<MenuItem[]>(menuItems);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [category, setCategory] = useState<NonNullable<MenuItem["category"]>>("onigiri");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [syncedMenuItems, setSyncedMenuItems] = useState(menuItems);
  if (syncedMenuItems !== menuItems) {
    setSyncedMenuItems(menuItems);
    setItems(menuItems);
  }

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setName("");
    setDescription("");
    setPrice(0);
    setCategory("onigiri");
    setImageUrl("");
    setIsActive(true);
    setIsHighlighted(false);
  }

  function beginEdit(item: MenuItem) {
    setEditingId(item.id);
    setShowForm(true);
    window.scrollTo(0, 0);
    setName(item.name);
    setDescription(item.description ?? "");
    setPrice(item.price);
    setCategory(item.category ?? "onigiri");
    setImageUrl(item.image_url ?? "");
    setIsActive(item.is_active);
    setIsHighlighted(item.is_highlighted);
  }

  async function handleSave() {
    const result = await upsertMenuItem({
      id: editingId,
      name,
      description,
      price,
      category,
      image_url: imageUrl,
      is_active: isActive,
      is_highlighted: isHighlighted,
    });

    if (!result.ok) {
      setFeedback({ type: "error", text: result.error ?? "Gagal menyimpan menu." });
      return;
    }

    setFeedback({ type: "success", text: editingId ? "Menu berhasil diperbarui." : "Menu berhasil ditambahkan." });
    resetForm();
  }

  async function handleToggleActive(id: string, nextValue: boolean) {
    const result = await toggleMenuItemActive(id, nextValue);

    if (!result.ok) {
      setFeedback({ type: "error", text: result.error ?? "Gagal memperbarui status aktif." });
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              is_active: nextValue,
            }
          : item,
      ),
    );
    setFeedback({ type: "success", text: nextValue ? "Menu diaktifkan." : "Menu dinonaktifkan." });
  }

  async function handleToggleHighlighted(id: string, nextValue: boolean) {
    const result = await toggleMenuItemHighlighted(id, nextValue);

    if (!result.ok) {
      setFeedback({ type: "error", text: result.error ?? "Gagal memperbarui status unggulan." });
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              is_highlighted: nextValue,
            }
          : item,
      ),
    );
    setFeedback({ type: "success", text: nextValue ? "Menu ditandai unggulan." : "Menu dihapus dari unggulan." });
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm("Yakin ingin menghapus menu ini?");
    if (!confirmed) {
      return;
    }

    const result = await deleteMenuItem(id);

    if (!result.ok) {
      setFeedback({ type: "error", text: result.error ?? "Gagal menghapus menu." });
      return;
    }

    setItems((current) => current.filter((item) => item.id !== id));
    setFeedback({ type: "success", text: "Menu berhasil dihapus." });
  }

  return (
    <div className="space-y-4">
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center justify-center gap-2 border-3 border-giri-black bg-giri-yellow px-4 py-2 font-black shadow-brutal-sm transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            <Plus size={16} strokeWidth={3} />
            Tambah menu
          </button>
        )}
      </div>

      {showForm && (
        <div className="border-3 border-giri-black bg-giri-white p-4 shadow-brutal md:p-6">
          <h3 className="mb-4 text-xl font-black">
            {editingId ? "Ubah menu" : "Tambah menu"}
          </h3>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-black text-giri-mute">
                Nama
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-black text-giri-mute">
                Deskripsi
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-black text-giri-mute">
                Harga
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-black text-giri-mute">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NonNullable<MenuItem["category"]>)}
                className="brutal-input w-full border-3 border-giri-black bg-giri-white p-2 font-medium transition-shadow"
              >
                <option value="onigiri">Onigiri</option>
                <option value="side_dish">Side Dish</option>
                <option value="drink">Drink</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-black text-giri-mute">
                Alamat gambar (opsional)
              </label>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="brutal-input w-full border-3 border-giri-black p-2 font-medium transition-shadow"
              />
            </div>

            <label className="flex items-center gap-2 border-3 border-giri-black bg-giri-bg px-3 py-2 font-bold text-giri-black">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4"
              />
              Aktif
            </label>

            <label className="flex items-center gap-2 border-3 border-giri-black bg-giri-bg px-3 py-2 font-bold text-giri-black">
              <input
                type="checkbox"
                checked={isHighlighted}
                onChange={(e) => setIsHighlighted(e.target.checked)}
                className="h-4 w-4"
              />
              Tandai Unggulan
            </label>

            <div className="flex items-end gap-2 md:col-span-2">
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 border-3 border-giri-black bg-giri-yellow px-4 py-2 font-black text-giri-black shadow-brutal-sm transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="border-3 border-giri-black bg-giri-bg px-4 py-2 font-black text-giri-black"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="bill">Belum ada menu. Tambahkan yang pertama supaya pelanggan bisa memesan.</p>
      ) : (
        <ul className="menu-list">
          {items.map((item) => (
            <li key={item.id} className={item.is_active ? "" : "off"}>
              <Image src={menuImage(item)} alt="" width={160} height={160} />
              <div>
                <h3>{item.name}</h3>
                <p>
                  <b>{formatRupiah(item.price)}</b>, {categoryLabels[item.category ?? "onigiri"]}
                  {!item.is_active && ", tidak dijual"}
                </p>
                {item.description && <p className="text-giri-mute">{item.description}</p>}
              </div>
              <div className="acts">
                <button type="button" className="chip" aria-pressed={item.is_active} onClick={() => handleToggleActive(item.id, !item.is_active)}>
                  Dijual
                </button>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={item.is_highlighted}
                  onClick={() => handleToggleHighlighted(item.id, !item.is_highlighted)}
                >
                  Unggulan
                </button>
                <button type="button" className="link" aria-label={`Ubah ${item.name}`} onClick={() => beginEdit(item)}>
                  Ubah
                </button>
                <button type="button" className="link text-giri-red" aria-label={`Hapus ${item.name}`} onClick={() => handleDelete(item.id)}>
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
