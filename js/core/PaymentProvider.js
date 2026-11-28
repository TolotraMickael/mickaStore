// @ts-nocheck

/**
 * Couche paiement provider-agnostique.
 *
 * - Le frontend ne parle jamais directement à MVola / Orange / Airtel.
 * - En local, seul le simulateur `mock` est disponible et uniquement en sandbox.
 * - Avec Supabase configuré, toutes les tentatives passent par les Edge Functions
 *   `payment-create` / `payment-simulate` et sont enregistrées en PostgreSQL.
 * - La clé service_role reste exclusivement côté serveur.
 */

export const PaymentStatus = Object.freeze({
  PENDING: "pending",
  SUBMITTED: "submitted",
  APPROVED: "approved",
  REJECTED: "rejected",
  FAILED: "failed",
});

export const PAYMENT_ACTIVE_STATUSES = new Set([
  PaymentStatus.PENDING,
  PaymentStatus.SUBMITTED,
  PaymentStatus.APPROVED,
]);

export const PAYMENT_STATUS_TRANSITIONS = {
  [PaymentStatus.PENDING]: [
    PaymentStatus.SUBMITTED,
    PaymentStatus.REJECTED,
    PaymentStatus.FAILED,
  ],
  [PaymentStatus.SUBMITTED]: [
    PaymentStatus.APPROVED,
    PaymentStatus.REJECTED,
    PaymentStatus.FAILED,
  ],
  [PaymentStatus.APPROVED]: [],
  [PaymentStatus.REJECTED]: [],
  [PaymentStatus.FAILED]: [],
};

export const PaymentProviders = Object.freeze({
  mock: {
    id: "mock",
    label: "Simulateur de paiement",
    real: false,
    requiresSandbox: true,
  },
  mvola: {
    id: "mvola",
    label: "MVola",
    real: true,
    requiresSandbox: false,
  },
  orange: {
    id: "orange",
    label: "Orange Money",
    real: true,
    requiresSandbox: false,
  },
  airtel: {
    id: "airtel",
    label: "Airtel Money",
    real: true,
    requiresSandbox: false,
  },
});

export function paymentRandomId(prefix) {
  const suffix =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  return prefix + "-" + suffix;
}

export function paymentClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function paymentNormalizeReference(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

export function paymentSameTransactionSet(a = [], b = []) {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

export const MockPaymentProvider = {
  KEY: "mickastore_mock_payments",
  provider: "mock",

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  },

  save(list) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  },

  all() {
    return this.load();
  },

  find(id) {
    return this.load().find((intent) => intent.id === id) || null;
  },

  clear() {
    this.save([]);
  },

  _validateCreate(input) {
    const amountAr = Number(input.amountAr);
    if (!Number.isInteger(amountAr) || amountAr <= 0) {
      throw new Error("Montant de paiement invalide");
    }

    const transactionIds = Array.isArray(input.transactionIds)
      ? input.transactionIds.map((id) => String(id || "").trim()).filter(Boolean)
      : [];
    if (transactionIds.length === 0) {
      throw new Error("Aucune transaction à payer");
    }
    if (new Set(transactionIds).size !== transactionIds.length) {
      throw new Error("Transactions en double dans la demande de paiement");
    }

    const idempotencyKey = String(input.idempotencyKey || "").trim();
    if (idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      throw new Error("Clé d'idempotence invalide");
    }

    return {
      amountAr,
      transactionIds,
      idempotencyKey,
      operator: String(input.operator || "").trim(),
      phone: String(input.phone || "").trim(),
      reference: String(input.reference || "").trim(),
    };
  },

  _findByReference(list, reference) {
    const target = paymentNormalizeReference(reference);
    if (!target) return null;
    return (
      list.find(
        (intent) =>
          intent.provider === this.provider &&
          paymentNormalizeReference(intent.providerRef) === target,
      ) || null
    );
  },

  create(input = {}) {
    const normalized = this._validateCreate(input);
    const list = this.load();

    const existing = list.find(
      (intent) => intent.idempotencyKey === normalized.idempotencyKey,
    );
    if (existing) {
      const samePayment =
        existing.provider === this.provider &&
        existing.amountAr === normalized.amountAr &&
        paymentSameTransactionSet(
          existing.transactionIds,
          normalized.transactionIds,
        );
      if (!samePayment) {
        throw new Error(
          "Clé d'idempotence déjà utilisée pour un autre paiement",
        );
      }
      return paymentClone(existing);
    }

    const activeTransactions = new Set(
      list
        .filter((intent) => PAYMENT_ACTIVE_STATUSES.has(intent.status))
        .flatMap((intent) => intent.transactionIds || []),
    );
    if (
      normalized.transactionIds.some((id) => activeTransactions.has(id))
    ) {
      throw new Error(
        "Un paiement est déjà en cours pour ces transactions",
      );
    }

    const providerRef =
      normalized.reference || paymentRandomId("MOCK");
    if (this._findByReference(list, providerRef)) {
      throw new Error("Référence de paiement déjà utilisée");
    }

    const intent = {
      id: paymentRandomId("MOCK"),
      provider: this.provider,
      providerRef,
      status: PaymentStatus.PENDING,
      amountAr: normalized.amountAr,
      currency: "MGA",
      operator: normalized.operator,
      phone: normalized.phone,
      transactionIds: normalized.transactionIds,
      idempotencyKey: normalized.idempotencyKey,
      environment: "sandbox",
      persisted: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    list.unshift(intent);
    if (!this.save(list)) {
      throw new Error(
        "Stockage local plein — impossible d'enregistrer le paiement simulé.",
      );
    }

    return paymentClone(intent);
  },

  transition(id, status, options = {}) {
    if (!PAYMENT_STATUS_TRANSITIONS[status]) {
      throw new Error("Statut de paiement invalide");
    }

    const list = this.load();
    const index = list.findIndex((intent) => intent.id === id);
    if (index === -1) {
      throw new Error("Tentative de paiement introuvable");
    }

    const intent = list[index];
    if (intent.status === status) return paymentClone(intent);

    const allowed = PAYMENT_STATUS_TRANSITIONS[intent.status] || [];
    if (!allowed.includes(status)) {
      throw new Error(
        "Transition de paiement invalide : " +
          intent.status +
          " -> " +
          status,
      );
    }

    const reference = String(options.reference || "").trim();
    if (reference) {
      const other = this._findByReference(list, reference);
      if (other && other.id !== intent.id) {
        throw new Error("Référence de paiement déjà utilisée");
      }
      intent.providerRef = reference;
    }

    intent.status = status;
    intent.updatedAt = Date.now();

    if (status === PaymentStatus.SUBMITTED) {
      intent.submittedAt = Date.now();
    } else if (status === PaymentStatus.APPROVED) {
      intent.approvedAt = Date.now();
      intent.failureReason = null;
    } else if (status === PaymentStatus.REJECTED) {
      intent.rejectedAt = Date.now();
      intent.failureReason = String(options.reason || "").trim() || null;
    } else if (status === PaymentStatus.FAILED) {
      intent.failedAt = Date.now();
      intent.failureReason = String(options.reason || "").trim() || null;
    }

    list[index] = intent;
    if (!this.save(list)) {
      throw new Error("Stockage local plein — mise à jour impossible.");
    }
    return paymentClone(intent);
  },

  submit(id, reference = "") {
    return this.transition(id, PaymentStatus.SUBMITTED, { reference });
  },

  approve(id) {
    return this.transition(id, PaymentStatus.APPROVED);
  },

  reject(id, reason = "") {
    return this.transition(id, PaymentStatus.REJECTED, { reason });
  },

  fail(id, reason = "") {
    return this.transition(id, PaymentStatus.FAILED, { reason });
  },

  confirm(id) {
    return this.approve(id);
  },

  cancel(id, reason = "") {
    return this.reject(id, reason);
  },
};

export const PaymentService = {
  providers() {
    return Object.values(PaymentProviders);
  },

  statuses() {
    return Object.values(PaymentStatus);
  },

  provider() {
    const config = window.MICKASTORE_CONFIG || {};
    return String(config.paymentProvider || "mock").toLowerCase();
  },

  isSandbox() {
    const config = window.MICKASTORE_CONFIG || {};
    return config.paymentSandbox === true;
  },

  isMock() {
    return this.provider() === "mock";
  },

  backendEnabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

  assertMockAllowed() {
    if (this.isMock() && !this.isSandbox()) {
      throw new Error("Paiement simulé interdit en production");
    }
  },

  newIdempotencyKey(prefix = "pay") {
    return paymentRandomId(prefix || "pay");
  },

  async createIntent(input = {}) {
    const provider = this.provider();
    const definition = PaymentProviders[provider];
    if (!definition) {
      throw new Error("Fournisseur de paiement inconnu : " + provider);
    }

    if (definition.requiresSandbox) this.assertMockAllowed();

    const payload = {
      ...input,
      provider,
      idempotencyKey:
        String(input.idempotencyKey || "").trim() ||
        this.newIdempotencyKey("pay"),
    };

    if (this.backendEnabled()) {
      const client = await MickaBackend.init();
      const { data, error } = await client.functions.invoke("payment-create", {
        body: payload,
      });

      if (error) {
        let message = error.message || "Création du paiement impossible";
        try {
          const details = await error.context?.json?.();
          if (details?.error) message = details.error;
        } catch (e) {}
        throw new Error(message);
      }

      return data?.intent || data;
    }

    if (provider !== "mock") {
      throw new Error(
        "Backend Supabase non configuré : seul le simulateur sandbox est disponible.",
      );
    }

    return MockPaymentProvider.create(payload);
  },

  async simulate(intentId, action, reason = "") {
    const normalizedAction = String(action || "").toLowerCase();
    if (!["submit", "approve", "reject", "fail"].includes(normalizedAction)) {
      throw new Error("Action de simulation invalide");
    }

    if (!this.isSandbox()) {
      throw new Error("Paiement simulé interdit en production");
    }
    this.assertMockAllowed();

    const isLocalIntent = String(intentId || "").startsWith("MOCK-");
    if (this.backendEnabled() && !isLocalIntent) {
      const client = await MickaBackend.init();
      const { data, error } = await client.functions.invoke(
        "payment-simulate",
        {
          body: { intentId, action: normalizedAction, reason },
        },
      );

      if (error) {
        let message = error.message || "Simulation du paiement impossible";
        try {
          const details = await error.context?.json?.();
          if (details?.error) message = details.error;
        } catch (e) {}
        throw new Error(message);
      }

      return data?.intent || data;
    }

    if (!isLocalIntent) {
      throw new Error("Tentative de paiement introuvable localement");
    }

    const intent = MockPaymentProvider.find(intentId);
    if (!intent) throw new Error("Tentative de paiement introuvable");

    if (normalizedAction === "approve" && intent.status === PaymentStatus.PENDING) {
      MockPaymentProvider.submit(intentId);
    }

    if (normalizedAction === "submit") {
      return MockPaymentProvider.submit(intentId);
    }
    if (normalizedAction === "approve") {
      return MockPaymentProvider.approve(intentId);
    }
    if (normalizedAction === "reject") {
      return MockPaymentProvider.reject(intentId, reason);
    }
    return MockPaymentProvider.fail(intentId, reason);
  },

  submitMock(intentId, reference = "") {
    return MockPaymentProvider.submit(intentId, reference);
  },

  approveMock(intentId) {
    return MockPaymentProvider.approve(intentId);
  },

  rejectMock(intentId, reason = "") {
    return MockPaymentProvider.reject(intentId, reason);
  },

  failMock(intentId, reason = "") {
    return MockPaymentProvider.fail(intentId, reason);
  },

  confirmMock(intentId) {
    return MockPaymentProvider.approve(intentId);
  },

  cancelMock(intentId, reason = "") {
    return MockPaymentProvider.reject(intentId, reason);
  },

  getMockIntent(intentId) {
    return MockPaymentProvider.find(intentId);
  },
};

globalThis.PaymentStatus = PaymentStatus;
globalThis.PAYMENT_ACTIVE_STATUSES = PAYMENT_ACTIVE_STATUSES;
globalThis.PAYMENT_STATUS_TRANSITIONS = PAYMENT_STATUS_TRANSITIONS;
globalThis.PaymentProviders = PaymentProviders;
globalThis.paymentRandomId = paymentRandomId;
globalThis.paymentClone = paymentClone;
globalThis.paymentNormalizeReference = paymentNormalizeReference;
globalThis.paymentSameTransactionSet = paymentSameTransactionSet;
globalThis.MockPaymentProvider = MockPaymentProvider;
globalThis.PaymentService = PaymentService;
