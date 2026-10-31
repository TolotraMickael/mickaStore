import type {
  PaymentProviderAdapter,
  ProviderPaymentInput,
  ProviderPaymentResult,
  ProviderWebhookEvent,
} from "./types.ts";

/**
 * Adaptateur Orange Money.
 * Préparé pour l'API marchand, volontairement désactivé par défaut :
 * définir ORANGE_ENABLED=true uniquement après validation de l'intégration.
 */
export const orangeAdapter: PaymentProviderAdapter = {
  id: "orange",
  label: "Orange Money",

  enabled(): boolean {
    return Deno.env.get("ORANGE_ENABLED") === "true";
  },

  async createPayment(_input: ProviderPaymentInput): Promise<ProviderPaymentResult> {
    if (!this.enabled()) {
      throw new Error("Orange Money n'est pas activé sur ce projet");
    }
    throw new Error("Intégration Orange Money préparée mais non implémentée");
  },

  async verifyWebhook(): Promise<boolean> {
    return false;
  },

  parseWebhook(_payload: Record<string, unknown>): ProviderWebhookEvent {
    throw new Error("Webhook Orange Money non implémenté");
  },
};
