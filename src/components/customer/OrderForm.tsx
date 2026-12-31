"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { submitOrder } from "@/app/guest/order/actions";
import { clearCart, summarize, type CartLine } from "@/lib/cart";
import type { DeliveryDay } from "@/lib/storefront";
import { formatDateIndonesian } from "@/lib/utils";
import { ADDRESS_REQUIRED, DEPARTMENT_REQUIRED, orderFormSchema } from "@/lib/validations";
import { CartBill } from "./CartBill";
import { PageTitle } from "./PageTitle";

const STORAGE_KEY = "giri-details";

const EMPTY = { name: "", place: "auto2000", department: "", address: "", whatsapp: "", payment: "qris" };
type Details = typeof EMPTY;
type Field = "name" | "department" | "address" | "whatsapp";

/** Details from the last order on this device, so that ordering again takes a few taps. */
function loadDetails(): Details {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, unknown>;
    const known = Object.keys(EMPTY).filter((key) => typeof stored[key] === "string");
    return { ...EMPTY, ...Object.fromEntries(known.map((key) => [key, stored[key]])) };
  } catch {
    return EMPTY;
  }
}

function saveDetails(details: Details) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Not remembered next time; the order itself is not affected.
  }
}

const CHECKS: Record<Field, (value: string) => string | undefined> = {
  name: (value) => orderFormSchema.shape.customer_name.safeParse(value).error?.issues[0].message,
  whatsapp: (value) => orderFormSchema.shape.whatsapp_number.safeParse(value).error?.issues[0].message,
  department: (value) => (value.trim() ? undefined : DEPARTMENT_REQUIRED),
  address: (value) => (value.trim() ? undefined : ADDRESS_REQUIRED),
};

interface OptionProps {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: (value: string) => void;
  title: string;
  children: ReactNode;
}

function Option({ name, value, checked, disabled, onSelect, title, children }: OptionProps) {
  return (
    <label className="opt">
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onSelect(value)} />
      <span>
        {title}
        <small>{children}</small>
      </span>
    </label>
  );
}

interface OrderFormProps {
  lines: CartLine[];
  days: DeliveryDay[];
  hasQris: boolean;
  onSent: () => void;
}

export function OrderForm({ lines, days, hasQris, onSent }: OrderFormProps) {
  const router = useRouter();
  const { count } = summarize(lines);
  const [details, setDetails] = useState(loadDetails);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // A ref, because a fast second tap can arrive before React disables the button.
  const lock = useRef(false);

  const fits = (day: DeliveryDay) => day.left >= count;
  const day = days.find((option) => option.date === pickedDate && fits(option)) ?? days.find(fits);

  const isOffice = details.place === "auto2000";
  // Cash is for the office only, unless there is no QRIS to pay with.
  const cashAllowed = isOffice || !hasQris;
  const payment = !hasQris || (details.payment === "cod" && cashAllowed) ? "cod" : "qris";

  function set(key: keyof Details, value: string) {
    setDetails((previous) => ({ ...previous, [key]: value }));
    // Once a field has an error, re-check it on every key so the message leaves as soon as it is right.
    if (key in errors) setErrors((previous) => ({ ...previous, [key]: CHECKS[key as Field](value) }));
  }

  function inputProps(field: Field) {
    const describedBy = [field === "whatsapp" && "whatsapp-hint", errors[field] && `${field}-error`].filter(Boolean);
    return {
      id: field,
      name: field,
      className: "input",
      value: details[field],
      onChange: (event: { target: { value: string } }) => set(field, event.target.value),
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": describedBy.join(" ") || undefined,
    };
  }

  const errorText = (field: Field) =>
    errors[field] && (
      <p className="err" id={`${field}-error`}>
        {errors[field]}
      </p>
    );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !day) return;

    const form = event.currentTarget;
    const fields: Field[] = ["name", isOffice ? "department" : "address", "whatsapp"];
    const found = Object.fromEntries(fields.map((field) => [field, CHECKS[field](details[field])]));
    setErrors(found);
    const firstInvalid = fields.find((field) => found[field]);
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }

    lock.current = true;
    setSending(true);
    setFailure(null);
    const result = await submitOrder({
      customer_name: details.name,
      whatsapp_number: details.whatsapp,
      delivery_type: isOffice ? "auto2000" : "external",
      department: isOffice ? details.department.trim() : undefined,
      notes: isOffice ? undefined : details.address.trim(),
      delivery_date: day.date,
      payment_method: payment,
      items: lines.map(({ item, variant, quantity }) => ({ menu_id: item.id, variant, quantity })),
    }).catch(() => ({
      error: "Koneksi terputus. Tanya penjual lewat WhatsApp apakah pesananmu sudah masuk sebelum mencoba lagi.",
    }));

    if ("error" in result) {
      lock.current = false;
      setSending(false);
      setFailure(result.error);
      // The menu, quota or cut-off may have changed since the page was opened.
      router.refresh();
      return;
    }
    // Keep the button locked: the next page is on its way.
    saveDetails(details);
    onSent();
    router.replace(`/guest/order-history/${result.order.id}${payment === "qris" ? "/bayar" : ""}`);
    clearCart();
  }

  return (
    <div className="wrap page">
      <PageTitle>Diantar ke mana?</PageTitle>
      <form className="form" noValidate onSubmit={handleSubmit}>
        <fieldset>
          <legend className="label">Hari</legend>
          <div className="opts three">
            {days.map((option) => {
              const [weekday, date] = formatDateIndonesian(option.date).split(", ");
              const [number, month] = date.split(" ");
              return (
                <Option
                  key={option.date}
                  name="day"
                  value={option.date}
                  checked={option.date === day?.date}
                  disabled={!fits(option)}
                  onSelect={setPickedDate}
                  title={weekday}
                >
                  {fits(option) ? `${Number(number)} ${month.slice(0, 3)}` : option.left ? `Sisa ${option.left}` : "Habis"}
                </Option>
              );
            })}
          </div>
          {!day && <p className="err">Kuotanya tidak cukup untuk {count} item. Kurangi dulu di halaman menu.</p>}
        </fieldset>

        <div>
          <label className="label" htmlFor="name">
            Nama
          </label>
          <input {...inputProps("name")} type="text" autoComplete="name" />
          {errorText("name")}
        </div>

        <fieldset>
          <legend className="label">Tempat</legend>
          <div className="opts two">
            <Option name="place" value="auto2000" checked={isOffice} onSelect={(value) => set("place", value)} title="Kantor Auto2000">
              Diantar ke mejamu
            </Option>
            <Option name="place" value="external" checked={!isOffice} onSelect={(value) => set("place", value)} title="Luar kantor">
              Khusus area Cipayung
            </Option>
          </div>
        </fieldset>

        {isOffice ? (
          <div>
            <label className="label" htmlFor="department">
              Divisi atau meja
            </label>
            <input {...inputProps("department")} type="text" placeholder="Misalnya Finance, lantai 2" />
            {errorText("department")}
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="address">
              Alamat lengkap
            </label>
            <textarea {...inputProps("address")} autoComplete="street-address" placeholder="Jalan, nomor, RT/RW, dan patokan" />
            {errorText("address")}
          </div>
        )}

        <div>
          <label className="label" htmlFor="whatsapp">
            Nomor WhatsApp
          </label>
          <p className="hint" id="whatsapp-hint">
            Untuk mengabari kalau pesananmu sampai.
          </p>
          <input {...inputProps("whatsapp")} type="tel" autoComplete="tel" />
          {errorText("whatsapp")}
        </div>

        <fieldset>
          <legend className="label">Cara bayar</legend>
          <div className="opts two">
            {hasQris && (
              <Option name="payment" value="qris" checked={payment === "qris"} onSelect={(value) => set("payment", value)} title="QRIS">
                Bayar sekarang
              </Option>
            )}
            <Option
              name="payment"
              value="cod"
              checked={payment === "cod"}
              disabled={!cashAllowed}
              onSelect={(value) => set("payment", value)}
              title="Tunai"
            >
              {cashAllowed ? "Bayar saat onigirinya sampai" : "Khusus kantor Auto2000"}
            </Option>
          </div>
        </fieldset>

        {failure && (
          <p role="alert" className="fail">
            {failure}
          </p>
        )}
        <button type="submit" className="btn main full" disabled={sending || !day}>
          {sending ? "Mengirim pesanan" : "Kirim pesanan"}
        </button>
      </form>
      <aside aria-label="Pesananmu">
        <CartBill lines={lines} />
      </aside>
    </div>
  );
}
