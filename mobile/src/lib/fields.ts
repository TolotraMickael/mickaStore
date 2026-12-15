import type { GameField } from "@/types/catalog";

const LABELS: Record<string, { label: string; placeholder: string }> = {
  playerId: {
    label: "Identifiant joueur",
    placeholder: "Ex : 123456789",
  },
  zoneId: {
    label: "Zone / ID serveur",
    placeholder: "Ex : 2001",
  },
  serverId: {
    label: "Serveur",
    placeholder: "Ex : Asia",
  },
};

export function fieldLabel(field: GameField): string {
  return LABELS[field.key]?.label ?? field.key;
}

export function fieldPlaceholder(field: GameField): string {
  return LABELS[field.key]?.placeholder ?? "";
}

export function validateFields(
  fields: GameField[],
  values: Record<string, string>,
): string | null {
  for (const field of fields) {
    if (field.required && !values[field.key]?.trim()) {
      return `${fieldLabel(field)} est requis.`;
    }
  }
  return null;
}
