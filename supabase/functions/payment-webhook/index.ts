import { handleOptions } from "../_shared/cors.ts";
import { errorResponse, HttpError, json } from "../_shared/http.ts";
import { adminClient } from "../_shared/auth.ts";
import {
  constantTimeEqual,
  hmacSha256Hex,
  isPaymentProvider,
  mapDatabaseError,
  REAL_PAYMENT_PROVIDERS,
  serializeIntent,
  type PaymentIntentRow,
} from "../_shared/payment.ts";
import { getProvider } from "../_shared/providers/index.ts";

Deno.serve(async (req) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "Méthode non autorisée", "method_not_allowed");
    }

    const url = new URL(req.url);
    const provider = String(
      url.searchParams.get("provider") ||
        req.headers.get("x-payment-provider") ||
        "",
    ).toLowerCase();

    if (!isPaymentProvider(provider) || !REAL_PAYMENT_PROVIDERS.includes(provider)) {
      throw new HttpError(
        400,
        "Webhook réservé aux fournisseurs Mobile Money réels",
        "invalid_provider",
      );
    }

    const adapter = getProvider(provider);
    if (!adapter.enabled()) {
      throw new HttpError(
        503,
        `Fournisseur ${provider} non activé`,
        "provider_disabled",
      );
    }

    const secret = Deno.env.get("PAYMENT_WEBHOOK_SECRET");
    if (!secret) {
      throw new HttpError(
        500,
        "Secret webhook non configuré",
        "server_config",
      );
    }

    const rawBody = await req.text();
    const signature = (req.headers.get("x-micka-signature") || "").replace(
      /^sha256=/i,
      "",
    );
    if (!signature) {
      throw new HttpError(401, "Signature webhook manquante", "invalid_signature");
    }

    const expected = await hmacSha256Hex(secret, rawBody);
    if (!constantTimeEqual(expected, signature.toLowerCase())) {
      throw new HttpError(401, "Signature webhook invalide", "invalid_signature");
    }

    let payload: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("objet attendu");
      }
      payload = parsed as Record<string, unknown>;
    } catch {
      throw new HttpError(400, "Payload webhook invalide", "invalid_json");
    }

    const verified = await adapter.verifyWebhook(rawBody, req.headers, payload);
    if (!verified) {
      throw new HttpError(
        501,
        `Vérification webhook ${provider} non implémentée`,
        "provider_not_implemented",
      );
    }

    const event = adapter.parseWebhook(payload);
    if (!event.intentId) {
      throw new HttpError(400, "intentId manquant", "invalid_intent");
    }
    if (!["submitted", "approved", "rejected", "failed"].includes(event.status)) {
      throw new HttpError(400, "Statut webhook invalide", "invalid_status");
    }

    const admin = adminClient();
    const { data, error } = await admin.rpc("update_payment_intent_status", {
      p_intent_id: event.intentId,
      p_status: event.status,
      p_provider_ref: event.providerRef || null,
      p_reason: event.reason || null,
      p_raw_payload: payload,
    });

    if (error) throw mapDatabaseError(error);
    return json({ received: true, intent: serializeIntent(data as PaymentIntentRow) });
  } catch (error) {
    return errorResponse(error);
  }
});
