const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const { stripExports } = require("./helpers/model");

const SOURCE = stripExports(
  fs.readFileSync(
    path.join(__dirname, "..", "js", "core", "PaymentProvider.js"),
    "utf8",
  ),
);

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    clear() {
      data.clear();
    },
  };
}

function loadPaymentModule(config = {}) {
  const localStorage = memoryStorage();
  const context = {
    window: {
      MICKASTORE_CONFIG: {
        paymentProvider: "mock",
        paymentSandbox: true,
        ...config,
      },
    },
    localStorage,
    crypto: globalThis.crypto,
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Set,
    Error,
    Promise,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(SOURCE, context, { filename: "PaymentProvider.js" });

  return {
    PaymentService: vm.runInContext("PaymentService", context),
    MockPaymentProvider: vm.runInContext("MockPaymentProvider", context),
    PaymentStatus: vm.runInContext("PaymentStatus", context),
    PaymentProviders: vm.runInContext("PaymentProviders", context),
  };
}

function paymentInput(overrides = {}) {
  return {
    amountAr: 10000,
    operator: "Yas",
    phone: "034 00 000 00",
    transactionIds: ["TRX-TEST-1"],
    idempotencyKey: "pay-key-0001",
    ...overrides,
  };
}

test("l'interface commune déclare mock, MVola, Orange Money et Airtel Money", () => {
  const { PaymentService } = loadPaymentModule();
  const ids = PaymentService.providers().map((provider) => provider.id).sort();
  assert.deepEqual(ids, ["airtel", "mock", "mvola", "orange"]);
  assert.deepEqual(PaymentService.statuses(), [
    "pending",
    "submitted",
    "approved",
    "rejected",
    "failed",
  ]);
});

test("le mock crée un paiement pending et l'idempotence renvoie le même", async () => {
  const { PaymentService, MockPaymentProvider } = loadPaymentModule();

  const first = await PaymentService.createIntent(paymentInput());
  assert.equal(first.status, "pending");
  assert.equal(first.provider, "mock");
  assert.equal(first.persisted, false);
  assert.ok(first.providerRef.startsWith("MOCK-"));

  const replay = await PaymentService.createIntent(paymentInput());
  assert.equal(replay.id, first.id);
  assert.equal(MockPaymentProvider.all().length, 1);
});

test("une clé d'idempotence réutilisée avec un autre montant est refusée", async () => {
  const { PaymentService } = loadPaymentModule();
  await PaymentService.createIntent(paymentInput());

  await assert.rejects(
    () => PaymentService.createIntent(paymentInput({ amountAr: 20000 })),
    /idempotence/i,
  );
});

test("une transaction active ne peut pas être payée deux fois", async () => {
  const { PaymentService } = loadPaymentModule();
  await PaymentService.createIntent(paymentInput());

  await assert.rejects(
    () =>
      PaymentService.createIntent(
        paymentInput({ idempotencyKey: "pay-key-0002" }),
      ),
    /déjà en cours/i,
  );
});

test("une référence de paiement ne peut pas être réutilisée", async () => {
  const { PaymentService } = loadPaymentModule();

  const first = await PaymentService.createIntent(paymentInput());
  await PaymentService.createIntent(
    paymentInput({
      transactionIds: ["TRX-TEST-2"],
      idempotencyKey: "pay-key-0002",
    }),
  );

  await assert.rejects(
    () =>
      PaymentService.createIntent(
        paymentInput({
          transactionIds: ["TRX-TEST-3"],
          idempotencyKey: "pay-key-0003",
          reference: first.providerRef,
        }),
      ),
    /déjà utilisée/i,
  );
});

test("le mock suit pending -> submitted -> approved", async () => {
  const { PaymentService } = loadPaymentModule();
  const intent = await PaymentService.createIntent(paymentInput());

  const submitted = PaymentService.submitMock(intent.id);
  assert.equal(submitted.status, "submitted");

  const approved = PaymentService.approveMock(intent.id);
  assert.equal(approved.status, "approved");

  assert.throws(
    () => PaymentService.rejectMock(intent.id, "trop tard"),
    /Transition/i,
  );
});

test("le mock rejette ou échoue un paiement avec un motif", async () => {
  const { PaymentService } = loadPaymentModule();

  const rejected = await PaymentService.createIntent(paymentInput());
  PaymentService.submitMock(rejected.id);
  const afterReject = PaymentService.rejectMock(rejected.id, "référence invalide");
  assert.equal(afterReject.status, "rejected");
  assert.equal(afterReject.failureReason, "référence invalide");

  const failed = await PaymentService.createIntent(
    paymentInput({
      transactionIds: ["TRX-TEST-4"],
      idempotencyKey: "pay-key-0004",
    }),
  );
  const afterFail = PaymentService.failMock(failed.id, "opérateur indisponible");
  assert.equal(afterFail.status, "failed");
  assert.equal(afterFail.failureReason, "opérateur indisponible");
});

test("simulate approve soumet puis approuve un paiement pending", async () => {
  const { PaymentService } = loadPaymentModule();
  const intent = await PaymentService.createIntent(paymentInput());

  const approved = await PaymentService.simulate(intent.id, "approve");
  assert.equal(approved.status, "approved");
});

test("le mock est interdit hors sandbox", async () => {
  const { PaymentService } = loadPaymentModule({ paymentSandbox: false });

  await assert.rejects(
    () => PaymentService.createIntent(paymentInput()),
    /interdit en production/i,
  );
  await assert.rejects(
    () => PaymentService.simulate("MOCK-inconnu", "approve"),
    /interdit en production/i,
  );
});

test("un fournisseur réel exige le backend Supabase", async () => {
  const { PaymentService } = loadPaymentModule({
    paymentProvider: "mvola",
    paymentSandbox: true,
  });

  await assert.rejects(
    () => PaymentService.createIntent(paymentInput()),
    /Backend Supabase non configuré/i,
  );
});
