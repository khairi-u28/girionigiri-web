"use client";

import type { OrderWithItems } from "@/types";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { formatWhatsAppMessage, generateWhatsAppLink } from "@/lib/whatsapp";

interface WhatsAppLinkProps {
  order: OrderWithItems;
  label: string;
  className: string;
}

/** Opens WhatsApp with the order summary, to the shop or, if no shop number is set, to the customer. */
export function WhatsAppLink({ order, label, className }: WhatsAppLinkProps) {
  const link = (origin?: string) =>
    generateWhatsAppLink(WHATSAPP_NUMBER || order.whatsapp_number, formatWhatsAppMessage(order, origin));

  return (
    <a
      href={link()}
      // The real address is only known in the browser.
      onClick={(event) => {
        event.currentTarget.href = link(window.location.origin);
      }}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {WHATSAPP_NUMBER ? label : "Simpan ringkasan ke WhatsApp-ku"}
    </a>
  );
}
