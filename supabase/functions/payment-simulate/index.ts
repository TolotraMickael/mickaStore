import { handleOptions } from "../_shared/cors.ts";
import { errorResponse, HttpError, json, readJson } from "../_shared/http.ts";
import { adminClient, requireUser } from "../_shared/auth.ts";
import {
  isSandbox,
  mapDatabaseError,
  serializeIntent,
  type PaymentIntentRow,
  type PaymentStatus,
} from "../_shared/payment.ts";

const ACTION_TO_STATUS: Record<string, PaymentStatus> = {
  submit: "submitted",
  approve: "approved",
  reject: "rejected",
  fail: "failed",
};

Deno.serve(async (req) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "Méthode non autorisée", "method_not_allowed");
    }

    if (!isSandbox()) {
      throw new HttpError(
        403,
        "Le simulateur de paiement est interdit en production",
        "mock_forbidden",
      );
    }

    const user = await requireUser(req);
    const body = await readJson(req);
    const intentId = String(body.intentId || "").trim();
    const action = String(body.action || "").toLowerCase();
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (!intentId) {
      throw new HttpError(400, "Tentative de paiement manquante", "invalid_intent");
    }

    if (!ACTION_TO_STATUS[action]) {
      throw new HttpError(
        400,
        "Action de simulation invalide",
        "invalid_action",
      );
    }

    const admin = adminClient();
    const { data: intent, error } = await admin
      .from("payment_intents")
      .select("*")
      .eq("id", intentId)
      .maybeSingle();

    if (error) throw mapDatabaseError(error);
    if (!intent) {
      throw new HttpError(404, "Tentative de paiement introuvable", "not_found");
    }

    const row = intent as PaymentIntentRow;
    if (row.created_by !== user.id) {
      throw new HttpError(403, "Cette tentative ne vous appartient pas", "forbidden");
    }
    if (row.provider !== "mock" || row.environment !== "sandbox") {
      throw new HttpError(
        403,
        "Seuls les paiements mock en sandbox sont simulables",
        "simulation_forbidden",
      );
    }

    let currentStatus = row.status;

    // Raccourci : approuver un paiement encore pending le soumet d'abord.
    if (action === "approve" && currentStatus === "pending") {
      const { data: submitted, error: submitError } = await admin.rpc(
        "update_payment_intent_status",
        {
          p_intent_id: intentId,
          p_status: "submitted",
          p_raw_payload: { simulated: true, step: "auto_submit" },
        },
      );
      if (submitError) throw mapDatabaseError(submitError);
      currentStatus = (submitted as PaymentIntentRow).status;
    }

    const { data, error: updateError } = await admin.rpc(
      "update_payment_intent_status",
      {
        p_intent_id: intentId,
        p_status: ACTION_TO_STATUS[action],
        p_reason: reason,
        p_raw_payload: {
          simulated: true,
          action,
          previousStatus: currentStatus,
        },
      },
    );

    if (updateError) throw mapDatabaseError(updateError);
    return json({ intent: serializeIntent(data as PaymentIntentRow) });
  } catch (error) {
    return errorResponse(error);
  }
});
