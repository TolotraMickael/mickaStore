import type {
  PaymentProviderAdapter,
  ProviderPaymentInput,
  ProviderPaymentResult,
  ProviderWebhookEvent,
} from "./types.ts";

export const mockAdapter: PaymentProviderAdapter = {
  id: "mock",
  label: "Simulateur de paiement",

  enabled(): boolean {
    return Deno.env.get("PAYMENT_SANDBOX") === "true";
  },

  async createPayment(input: ProviderPaymentInput): Promise<ProviderPaymentResult> {
    if (!this.enabled()) {
      throw new Error("Le simulateur de paiement est désactivé hors sandbox");
    }

    return {
      providerRef: `MOCK-${crypto.randomUUID()}`,
      status: "pending",
      raw: {
        simulated: true,
        operator: input.operator,
        phone: input.phone,
        idempotencyKey: input.idempotencyKey,
      },
    };
  },

  async verifyWebhook(): Promise<boolean> {
    return false;
  },

  parseWebhook(payload: Record<string, unknown>): ProviderWebhookEvent {
    return {
      intentId: String(payload.intentId || ""),
      status: String(payload.status || ""),
      providerRef: payload.providerRef ? String(payload.providerRef) : undefined,
      reason: payload.reason ? String(payload.reason) : undefined,
      raw: payload,
    };
  },
};
