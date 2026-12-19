import { ADMIN_SMS_PHONE } from "@/lib/constants";
import { getStoreSettings, formatMgPhoneForWa } from "@/lib/store-settings";

const DEFAULT_WHATSAPP_NUMBER = ADMIN_SMS_PHONE.replace(/\D/g, "").replace(/^0/, "261");

export function whatsappLink(message: string): string {
  const settings = getStoreSettings();
  const number = formatMgPhoneForWa(settings.whatsapp) || DEFAULT_WHATSAPP_NUMBER;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
