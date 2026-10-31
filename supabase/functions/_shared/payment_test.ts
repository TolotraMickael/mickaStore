import {
  assertEquals,
  assertRejects,
  assertThrows,
} from "jsr:@std/assert@1";
import {
  assertProviderAllowed,
  assertTransition,
  constantTimeEqual,
  hmacSha256Hex,
  serializeIntent,
  validateCreateInput,
  type PaymentIntentRow,
} from "./payment.ts";
import { getProvider } from "./providers/index.ts";

Deno.test("validateCreateInput normalise une demande valide", () => {
  const input = validateCreateInput({
    provider: "mock",
    amountAr: 25000,
    currency: "mga",
    transactionIds: ["TRX-1", "TRX-2"],
    idempotencyKey: "pay-key-123456",
    operator: "Yas",
    phone: "034 00 000 00",
  });

  assertEquals(input.provider, "mock");
  assertEquals(input.amountAr, 25000);
  assertEquals(input.currency, "MGA");
  assertEquals(input.transactionIds, ["TRX-1", "TRX-2"]);
  assertEquals(input.reference, "");
});

Deno.test("validateCreateInput refuse les montants et doublons invalides", () => {
  assertThrows(
    () => validateCreateInput({ provider: "mock", amountAr: 0 }),
    Error,
    "Montant invalide",
  );

  assertThrows(
    () =>
      validateCreateInput({
        provider: "mock",
        amountAr: 1000,
        transactionIds: ["TRX-1", "TRX-1"],
        idempotencyKey: "pay-key-123456",
      }),
    Error,
    "Transactions en double",
  );

  assertThrows(
    () =>
      validateCreateInput({
        provider: "paypal",
        amountAr: 1000,
        transactionIds: ["TRX-1"],
        idempotencyKey: "pay-key-123456",
      }),
    Error,
    "Fournisseur",
  );
});

Deno.test("le mock est interdit en production", () => {
  assertThrows(
    () => assertProviderAllowed("mock", "production"),
    Error,
    "interdit en production",
  );
  assertEquals(assertProviderAllowed("mock", "sandbox"), undefined);
  assertEquals(assertProviderAllowed("mvola", "production"), undefined);
});

Deno.test("les transitions de statut sont strictes", () => {
  assertEquals(assertTransition("pending", "submitted"), undefined);
  assertEquals(assertTransition("submitted", "approved"), undefined);
  assertEquals(assertTransition("approved", "approved"), undefined);

  assertThrows(
    () => assertTransition("pending", "approved"),
    Error,
    "Transition de paiement invalide",
  );
  assertThrows(
    () => assertTransition("approved", "rejected"),
    Error,
    "Transition de paiement invalide",
  );
});

Deno.test("les adaptateurs réels sont préparés mais désactivés par défaut", async () => {
  for (const id of ["mvola", "orange", "airtel"] as const) {
    const adapter = getProvider(id);
    assertEquals(adapter.id, id);
    assertEquals(adapter.enabled(), false);
    await assertRejects(
      () =>
        adapter.createPayment({
          provider: id,
          operator: "test",
          phone: "",
          amountAr: 1000,
          currency: "MGA",
          transactionIds: ["TRX-1"],
          idempotencyKey: "pay-key-123456",
          reference: "",
          environment: "sandbox",
        }),
      Error,
      "n'est pas activé",
    );
  }
});

Deno.test("HMAC SHA-256 est déterministe et comparable sans fuite", async () => {
  const a = await hmacSha256Hex("secret-test", '{"id":"1"}');
  const b = await hmacSha256Hex("secret-test", '{"id":"1"}');
  const c = await hmacSha256Hex("secret-test", '{"id":"2"}');

  assertEquals(a, b);
  assertEquals(a.length, 64);
  assertEquals(/^[0-9a-f]+$/.test(a), true);
  assertEquals(constantTimeEqual(a, b), true);
  assertEquals(constantTimeEqual(a, c), false);
});

Deno.test("serializeIntent expose un contrat frontend stable", () => {
  const row: PaymentIntentRow = {
    id: "00000000-0000-0000-0000-000000000001",
    transaction_ids: ["TRX-1"],
    provider: "mock",
    provider_ref: "MOCK-1",
    amount_ar: 5000,
    currency: "MGA",
    status: "pending",
    idempotency_key: "pay-key-123456",
    raw_payload: {},
    operator: "Yas",
    customer_phone: "034",
    environment: "sandbox",
    created_by: "00000000-0000-0000-0000-000000000002",
    failure_reason: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };

  const serialized = serializeIntent(row);
  assertEquals(serialized.amountAr, 5000);
  assertEquals(serialized.transactionIds, ["TRX-1"]);
  assertEquals(serialized.providerRef, "MOCK-1");
  assertEquals(serialized.status, "pending");
});
