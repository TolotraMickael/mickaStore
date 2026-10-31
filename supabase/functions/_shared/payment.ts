import { HttpError } from "./http.ts";

export const PAYMENT_STATUSES = [
  "pending",
  "submitted",
  "approved",
  "rejected",
  "failed",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_PROVIDERS = ["mock", "mvola", "orange", "airtel"] as const;
export type PaymentProviderId = (typeof PAYMENT_PROVIDERS)[number];

export const REAL_PAYMENT_PROVIDERS: PaymentProviderId[] = [
  "mvola",
  "orange",
  "airtel",
];

export type PaymentEnvironment = "sandbox" | "production";

export interface CreatePaymentInput {
  provider: PaymentProviderId;
  operator: string;
  phone: string;
  amountAr: number;
  currency: string;
  transactionIds: string[];
  idempotencyKey: string;
  reference: string;
}

export interface PaymentIntentRow {
  id: string;
  transaction_ids: string[];
  provider: PaymentProviderId;
  provider_ref: string | null;
  amount_ar: number;
  currency: string;
  status: PaymentStatus;
  idempotency_key: string;
  raw_payload: Record<string, unknown>;
  operator: string;
  customer_phone: string;
  environment: PaymentEnvironment;
  created_by: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export function paymentEnvironment(): PaymentEnvironment {
  return Deno.env.get("PAYMENT_SANDBOX") === "true" ? "sandbox" : "production";
}

export function isSandbox(): boolean {
  return paymentEnvironment() === "sandbox";
}

export function isPaymentProvider(value: unknown): value is PaymentProviderId {
  return (
    typeof value === "string" &&
    (PAYMENT_PROVIDERS as readonly string[]).includes(value)
  );
}

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    (PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

export function assertProviderAllowed(
  provider: PaymentProviderId,
  environment: PaymentEnvironment,
): void {
  if (REAL_PAYMENT_PROVIDERS.includes(provider)) return;

  if (provider === "mock" && environment !== "sandbox") {
    throw new HttpError(
      403,
      "Paiement simulé interdit en production",
      "mock_forbidden",
    );
  }
}

export function assertTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (from === to) return;

  const allowed =
    (from === "pending" && ["submitted", "rejected", "failed"].includes(to)) ||
    (from === "submitted" && ["approved", "rejected", "failed"].includes(to));

  if (!allowed) {
    throw new HttpError(
      409,
      `Transition de paiement invalide : ${from} -> ${to}`,
      "invalid_transition",
    );
  }
}

function textField(
  body: Record<string, unknown>,
  key: string,
  { min = 0, max = 120, fallback = "" } = {},
): string {
  const raw = body[key];
  if (raw == null) return fallback;
  if (typeof raw !== "string") {
    throw new HttpError(400, `Champ ${key} invalide`, "invalid_field");
  }

  const value = raw.trim();
  if (value.length < min || value.length > max) {
    throw new HttpError(400, `Champ ${key} invalide`, "invalid_field");
  }
  return value;
}

export function validateCreateInput(
  body: Record<string, unknown>,
): CreatePaymentInput {
  const provider = String(body.provider || "").toLowerCase();
  if (!isPaymentProvider(provider)) {
    throw new HttpError(
      400,
      "Fournisseur de paiement invalide",
      "invalid_provider",
    );
  }

  const amountAr = Number(body.amountAr);
  if (!Number.isInteger(amountAr) || amountAr <= 0) {
    throw new HttpError(400, "Montant invalide", "invalid_amount");
  }

  const rawIds = body.transactionIds;
  if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > 50) {
    throw new HttpError(
      400,
      "Transactions à payer invalides",
      "invalid_transactions",
    );
  }

  const transactionIds = rawIds.map((id) => {
    if (typeof id !== "string" || id.trim() === "") {
      throw new HttpError(400, "Transaction invalide", "invalid_transactions");
    }
    return id.trim();
  });

  if (new Set(transactionIds).size !== transactionIds.length) {
    throw new HttpError(
      400,
      "Transactions en double dans la demande",
      "duplicate_transactions",
    );
  }

  const currency = textField(body, "currency", { fallback: "MGA", max: 3 })
    .toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new HttpError(400, "Devise invalide", "invalid_currency");
  }

  const idempotencyKey = textField(body, "idempotencyKey", {
    min: 8,
    max: 128,
  });
  const operator = textField(body, "operator", { max: 40 });
  const phone = textField(body, "phone", { max: 32 });
  const reference = textField(body, "reference", { max: 120 });

  return {
    provider,
    amountAr,
    currency,
    transactionIds,
    idempotencyKey,
    operator,
    phone,
    reference,
  };
}

export function serializeIntent(row: PaymentIntentRow) {
  return {
    id: row.id,
    provider: row.provider,
    operator: row.operator,
    phone: row.customer_phone,
    amountAr: row.amount_ar,
    currency: row.currency,
    status: row.status,
    providerRef: row.provider_ref,
    transactionIds: row.transaction_ids,
    environment: row.environment,
    failureReason: row.failure_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDatabaseError(error: { message?: string }): HttpError {
  const message = error?.message || "Erreur de base de données";

  if (
    message.includes("Référence de paiement déjà utilisée") ||
    message.includes("déjà en cours") ||
    message.includes("idempotence")
  ) {
    return new HttpError(409, message, "payment_conflict");
  }

  if (
    message.includes("introuvable") ||
    message.includes("Montant incohérent") ||
    message.includes("non éligibles") ||
    message.includes("invalide")
  ) {
    return new HttpError(400, message, "invalid_payment");
  }

  if (message.includes("Paiement simulé interdit")) {
    return new HttpError(403, message, "mock_forbidden");
  }

  return new HttpError(400, message, "payment_rejected");
}

export async function hmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return [...new Uint8Array(signature)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
