import type {
  CreatePaymentInput,
  PaymentEnvironment,
  PaymentProviderId,
} from "../payment.ts";

export interface ProviderPaymentInput extends CreatePaymentInput {
  environment: PaymentEnvironment;
}

export interface ProviderPaymentResult {
  providerRef: string;
  status: "pending" | "submitted";
  raw: Record<string, unknown>;
}

export interface ProviderWebhookEvent {
  intentId: string;
  status: string;
  providerRef?: string;
  reason?: string;
  raw: Record<string, unknown>;
}

/**
 * Contrat commun aux fournisseurs Mobile Money.
 * Les adaptateurs réels restent désactivés tant que leur API n'est pas branchée.
 */
export interface PaymentProviderAdapter {
  id: PaymentProviderId;
  label: string;
  enabled(): boolean;
  createPayment(input: ProviderPaymentInput): Promise<ProviderPaymentResult>;
  verifyWebhook(
    rawBody: string,
    headers: Headers,
    payload: Record<string, unknown>,
  ): Promise<boolean>;
  parseWebhook(payload: Record<string, unknown>): ProviderWebhookEvent;
}
