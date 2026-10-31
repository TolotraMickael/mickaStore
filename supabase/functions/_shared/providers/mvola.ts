import type {
  PaymentProviderAdapter,
  ProviderPaymentInput,
  ProviderPaymentResult,
  ProviderWebhookEvent,
} from "./types.ts";

/**
 * Adaptateur MVola (Telma).
 * Préparé pour l'API marchand, volontairement désactivé par défaut :
 * définir MVOLA_ENABLED=true uniquement après validation de l'intégration.
 */
export const mvolaAdapter: PaymentProviderAdapter = {
  id: "mvola",
  label: "MVola",

  enabled(): boolean {
    return Deno.env.get("MVOLA_ENABLED") === "true";
  },

  async createPayment(_input: ProviderPaymentInput): Promise<ProviderPaymentResult> {
    if (!this.enabled()) {
      throw new Error("MVola n'est pas activé sur ce projet");
    }
    throw new Error("Intégration MVola préparée mais non implémentée");
  },

  async verifyWebhook(): Promise<boolean> {
    return false;
  },

  parseWebhook(_payload: Record<string, unknown>): ProviderWebhookEvent {
    throw new Error("Webhook MVola non implémenté");
  },
};
