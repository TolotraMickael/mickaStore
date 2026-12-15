import { PAYMENT_OPERATORS } from "@/lib/constants";

export type OperatorId = (typeof PAYMENT_OPERATORS)[number]["id"];

export function getOperator(id: string | null | undefined) {
  return PAYMENT_OPERATORS.find((operator) => operator.id === id);
}

export function operatorLabel(id: string | null | undefined): string {
  return getOperator(id)?.name ?? "—";
}
