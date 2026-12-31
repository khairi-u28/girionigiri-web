import { z } from "zod";


// Only images served from our Supabase storage or the Unsplash placeholders are allowed
// (must match next.config.ts images.remotePatterns).
const SUPABASE_HOST = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : null;

function isAllowedImageUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    return u.hostname === "images.unsplash.com" || (SUPABASE_HOST !== null && u.hostname === SUPABASE_HOST);
  } catch {
    return false;
  }
}

const allowedImageUrl = z
  .string()
  .trim()
  .url("URL gambar tidak valid")
  .refine(isAllowedImageUrl, "Gambar harus diunggah ke Supabase Storage proyek ini (https).");

export const MAX_ITEM_QUANTITY = 50;

export const DEPARTMENT_REQUIRED = "Isi divisi atau meja, supaya tidak nyasar.";
export const ADDRESS_REQUIRED = "Tulis alamat lengkapnya.";

export const orderFormSchema = z
  .object({
    customer_name: z.string().trim().min(2, "Isi namamu dulu."),
    whatsapp_number: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+62|62|0)[0-9]{8,12}$/, "Nomornya belum pas. Contoh: 0812 3456 7890.")),
    delivery_type: z.enum(["auto2000", "cipayung_pickup", "external"]),
    department: z.string().optional(),
    delivery_date: z.iso.date({ error: "Pilih tanggal pengiriman" }),
    payment_method: z.enum(["qris", "cod"]),
    notes: z.string().optional(),
    items: z
      .array(
        z.object({
          menu_id: z.string().uuid(),
          quantity: z.number().int().min(0).max(MAX_ITEM_QUANTITY),
          variant: z.enum(["pedas", "tidak", "none"]).optional(),
        }),
      )
      .min(1, "Pilih minimal 1 menu"),
  })
  .superRefine((data, ctx) => {
    if (data.delivery_type === "auto2000" && !data.department?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: DEPARTMENT_REQUIRED,
        path: ["department"],
      });
    }
    if (data.delivery_type === "external" && !data.notes?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: ADDRESS_REQUIRED,
        path: ["notes"],
      });
    }
    const itemCount = data.items.reduce((sum, item) => sum + item.quantity, 0);
    if (itemCount < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih minimal 1 item menu",
        path: ["items"],
      });
    }
  });

export type OrderFormInput = z.input<typeof orderFormSchema>;
export type OrderFormValues = z.output<typeof orderFormSchema>;

export const inventoryItemSchema = z.object({
  id: z.string().uuid().nullable().optional(),
  name: z.string().min(1, "Nama bahan wajib diisi"),
  unit: z.string().optional(),
  stock_qty: z.number().min(0, "Stok tidak boleh negatif"),
});

export const menuItemSchema = z.object({
  id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(1, "Nama menu wajib diisi"),
  description: z.string().trim().max(500).optional().nullable(),
  price: z.coerce.number().min(1, "Harga harus lebih dari 0"),
  category: z.enum(["onigiri", "side_dish", "drink"], {
    error: "Kategori wajib dipilih",
  }),
  image_url: allowedImageUrl
    .or(z.literal(""))
    .optional()
    .nullable(),
  is_active: z.boolean(),
  is_highlighted: z.boolean(),
});

export const recipeItemSchema = z.object({
  menu_id: z.string().uuid("Menu tidak valid"),
  inventory_id: z.string().uuid("Bahan tidak valid"),
  qty_needed: z.number().min(0.01, "Jumlah harus lebih dari 0"),
});

export const storeSettingsSchema = z.object({
  id: z.number().int().default(1),
  is_open: z.boolean(),
  cut_off_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam harus HH:MM"),
  daily_quota: z.number().int().min(1).max(999),
  marquee_text: z.string(),
  announcement_active: z.boolean(),
  announcement_title: z.string(),
  announcement_body: z.string(),
  qris_url: allowedImageUrl.or(z.literal("")),
});
