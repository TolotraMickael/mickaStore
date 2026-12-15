import { ADMIN_SMS_PHONE } from "@/lib/constants";

const WHATSAPP_NUMBER = ADMIN_SMS_PHONE.replace(/\D/g, "").replace(/^0/, "261");

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
