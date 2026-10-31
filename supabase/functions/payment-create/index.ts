import { handleOptions } from "../_shared/cors.ts";
import { errorResponse, HttpError, json, readJson } from "../_shared/http.ts";
import { adminClient, requireUser } from "../_shared/auth.ts";
import {
  assertProviderAllowed,
  mapDatabaseError,
  paymentEnvironment,
  serializeIntent,
  validateCreateInput,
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

    const user = await requireUser(req);
    const input = validateCreateInput(await readJson(req));
    const environment = paymentEnvironment();

    assertProviderAllowed(input.provider, environment);

    const admin = adminClient();

    // Idempotence avant tout appel fournisseur : ne jamais recréer un paiement.
    const { data: existing, error: existingError } = await admin
      .from("payment_intents")
      .select("*")
      .eq("idempotency_key", input.idempotencyKey)
      .maybeSingle();

    if (existingError) throw mapDatabaseError(existingError);

    if (existing) {
      const sameTransactions =
        existing.transaction_ids.length === input.transactionIds.length &&
        input.transactionIds.every((id: string) =>
          existing.transaction_ids.includes(id)
        );

      if (
        existing.created_by !== user.id ||
        existing.provider !== input.provider ||
        existing.amount_ar !== input.amountAr ||
        !sameTransactions
      ) {
        throw new HttpError(
          409,
          "Clé d'idempotence déjà utilisée pour un autre paiement",
          "idempotency_conflict",
        );
      }

      return json({ intent: serializeIntent(existing as PaymentIntentRow) });
    }

    const adapter = getProvider(input.provider);
    if (!adapter.enabled()) {
      throw new HttpError(
        503,
        `Fournisseur ${input.provider} non activé`,
        "provider_disabled",
      );
    }

    let providerResult;
    try {
      providerResult = await adapter.createPayment({ ...input, environment });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Fournisseur indisponible";
      throw new HttpError(503, message, "provider_unavailable");
    }

    const { data, error } = await admin.rpc("create_payment_intent", {
      p_user_id: user.id,
      p_provider: input.provider,
      p_operator: input.operator,
      p_customer_phone: input.phone,
      p_amount_ar: input.amountAr,
      p_currency: input.currency,
      p_transaction_ids: input.transactionIds,
      p_idempotency_key: input.idempotencyKey,
      p_provider_ref: providerResult.providerRef || input.reference,
      p_environment: environment,
      p_raw_payload: {
        ...providerResult.raw,
        providerStatus: providerResult.status,
      },
    });

    if (error) throw mapDatabaseError(error);
    return json({ intent: serializeIntent(data as PaymentIntentRow) }, 201);
  } catch (error) {
    return errorResponse(error);
  }
});
