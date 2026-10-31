import type {
  PaymentProviderAdapter,
  ProviderPaymentInput,
  ProviderPaymentResult,
  ProviderWebhookEvent,
} from "./types.ts";

/**
 * Adaptateur Airtel Money.
 * Préparé pour l'API marchand, volontairement désactivé par défaut :
 * définir AIRTEL_ENABLED=true uniquement après validation de l'intégration.
 */
export const airtelAdapter: PaymentProviderAdapter = {
  id: "airtel",
  label: "Airtel Money",

  enabled(): boolean {
    return Deno.env.get("AIRTEL_ENABLED") === "true";
  },

  async createPayment(_input: ProviderPaymentInput): Promise<ProviderPaymentResult> {
    if (!this.enabled()) {
      throw new Error("Airtel Money n'est pas activé sur ce projet");
    }
    throw new Error("Intégration Airtel Money préparée mais non implémentée");
  },

  async verifyWebhook(): Promise<boolean> {
    return false;
  },

  parseWebhook(_payload: Record<string, unknown>): ProviderWebhookEvent {
    throw new Error("Webhook Airtel Money non implémenté");
  },
};
