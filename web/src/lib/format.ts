const AR_FORMATTER = new Intl.NumberFormat("fr-MG", {
  maximumFractionDigits: 0,
});

/** Formate un montant en ariary : 12 500 Ar */
export function formatAr(value: number): string {
  return `${AR_FORMATTER.format(Math.round(value))} Ar`;
}

/** Formate un nombre avec séparateurs d'espaces insécables. */
export function formatNumber(value: number): string {
  return AR_FORMATTER.format(value);
}

export function formatDate(
  value: Date | string | number,
  locale = "fr-MG",
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatRelative(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  const diff = date.getTime() - Date.now();
  const minutes = Math.round(diff / 60_000);
  if (Math.abs(minutes) < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} j`;
}
