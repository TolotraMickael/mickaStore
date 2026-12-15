export function formatAr(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  // Espace fine insécable, comme le formatage `fr-MG` du site web.
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");
  return `${grouped} Ar`;
}

const DATE_TIME = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DATE_ONLY = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatDate(timestamp: number, withTime = true): string {
  if (!timestamp) return "—";
  const date = new Date(timestamp);
  return (withTime ? DATE_TIME : DATE_ONLY).format(date);
}

export function normalizePhone(value: string): string {
  return value.replace(/[^\d]/g, "");
}

export function isValidPhone(value: string): boolean {
  const digits = normalizePhone(value);
  return digits.length >= 9 && digits.length <= 13;
}

export function normalizeReference(value: string): string {
  return value.trim().toUpperCase();
}
