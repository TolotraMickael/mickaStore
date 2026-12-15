export const ADMIN_SMS_PHONE = "034 80 970 30";

export interface PaymentOperator {
  id: "yas" | "airtel" | "orange";
  name: string;
  shortName: string;
  number: string;
  holder: string;
  color: string;
}

export const PAYMENT_OPERATORS: PaymentOperator[] = [
  {
    id: "yas",
    name: "Yas (Telma Money)",
    shortName: "Yas",
    number: "034 80 970 30",
    holder: "Tolotra Michaël",
    color: "#FF9500",
  },
  {
    id: "airtel",
    name: "Airtel Money",
    shortName: "Airtel",
    number: "033 36 665 25",
    holder: "Miora Marinah",
    color: "#FF3B30",
  },
  {
    id: "orange",
    name: "Orange Money",
    shortName: "Orange",
    number: "032 65 290 99",
    holder: "Tolotra Michaël",
    color: "#F77737",
  },
];

export function getOperator(id: string | null | undefined) {
  return PAYMENT_OPERATORS.find((operator) => operator.id === id);
}

export const DELIVERY_HOURS = "08h – 22h";

export const WHATSAPP_NUMBER = ADMIN_SMS_PHONE.replace(/\D/g, "").replace(
  /^0/,
  "261",
);

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const SUPPORT_EMAIL = "support@micka-store.vercel.app";
export const SITE_URL = "https://micka-store.vercel.app";
