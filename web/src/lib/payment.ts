import { PAYMENT_OPERATORS } from "@/lib/constants";
import type { AdminSettings } from "@/lib/admin-settings-api";
import { getStoreSettings } from "@/lib/store-settings";

export type OperatorId = (typeof PAYMENT_OPERATORS)[number]["id"];

export interface PaymentOperator {
  id: OperatorId;
  name: string;
  number: string;
  holder: string;
  image: string;
  accent: string;
  enabled: boolean;
}

const SETTING_BY_ID: Record<OperatorId, AdminSettings["payments"][number]["id"]> = {
  yas: "mvola",
  airtel: "airtel",
  orange: "orange",
};

export function getPaymentOperators(settings: AdminSettings = getStoreSettings()): PaymentOperator[] {
  return PAYMENT_OPERATORS.map((op) => {
    const setting = settings.payments.find((p) => p.id === SETTING_BY_ID[op.id]);
    return {
      ...op,
      number: setting?.phone?.trim() || op.number,
      holder: setting?.holder?.trim() || op.holder,
      enabled: setting?.enabled ?? true,
    };
  });
}

export function getEnabledPaymentOperators(settings?: AdminSettings): PaymentOperator[] {
  return getPaymentOperators(settings).filter((op) => op.enabled);
}

export function getOperator(id: string | null | undefined, settings?: AdminSettings): PaymentOperator | undefined {
  return getPaymentOperators(settings).find((operator) => operator.id === id);
}

export function operatorLabel(id: string | null | undefined): string {
  return getOperator(id)?.name ?? "—";
}
