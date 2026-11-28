// @ts-nocheck

export const CheckoutState = {
  accounts: [],
  operator: null,
  screenshot: "",
  locked: false,
};

export function checkoutToast(message) {
  const toast = document.getElementById("toast");
  const msg = document.getElementById("toast-message");
  if (!toast || !msg) return;
  msg.textContent = message;
  toast.classList.remove("opacity-0", "pointer-events-none");
  toast.classList.add("opacity-100");
  setTimeout(() => {
    toast.classList.add("opacity-0", "pointer-events-none");
    toast.classList.remove("opacity-100");
  }, 2800);
}

export function checkoutEscape(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function checkoutTotal() {
  return CheckoutState.accounts.reduce(
    (sum, account) => sum + Number(account?.price_ar || 0),
    0,
  );
}

async function setupCheckout() {
  if (window.Components) window.Components.mount();
  StoreModel.load();
  AuthModel.init();
  Storage.load();
  await AuthModel.hydrateBackendSession();
  if (AccountStoreModel.backendEnabled()) {
    try {
      await AccountStoreModel.hydrateBackendAccounts();
    } catch (error) {
      console.warn("Catalogue Supabase des comptes indisponible", error);
    }
  }
  try {
    lucide.createIcons();
  } catch (e) {}

  const user = AuthModel.currentUser;
  if (!user) {
    document.getElementById("checkout-blocked")?.classList.remove("hidden");
    return;
  }

  AccountStoreModel.expireReservations();
  CheckoutState.accounts = CartModel.accountItems
    .map((item) => AccountStoreModel.find(item.accountId))
    .filter(
      (account) =>
        account &&
        account.status === "reserve" &&
        (!account.reserved_until || account.reserved_until > Date.now()),
    );

  CartModel.accountItems.forEach((item) => {
    const account = AccountStoreModel.find(item.accountId);
    if (
      !account ||
      account.status === "en_ligne" ||
      account.status === "vendu"
    ) {
      CartModel.removeAccountSilently(item.accountId);
    }
  });

  if (CheckoutState.accounts.length === 0) {
    document.getElementById("checkout-empty")?.classList.remove("hidden");
    return;
  }

  document.getElementById("checkout-content")?.classList.remove("hidden");
  document.getElementById("checkout-bar")?.classList.remove("hidden");
  const nameInput = document.getElementById("buyer-name");
  if (nameInput) nameInput.value = user.name || "";

  renderAccounts();
  renderOperators();
  updateTotal();
  updateCountdown();
  bindEvents();
  setInterval(updateCountdown, 1000);
  setInterval(checkReservationState, 2000);
}

export function renderAccounts() {
  const container = document.getElementById("checkout-accounts");
  if (!container) return;
  container.innerHTML = CheckoutState.accounts
    .map((account) => {
      const cover =
        account.images_proof?.[0] || gameCoverFor(account.game_type);
      return `
        <div class="flex items-center gap-3 p-3 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800">
          <img src="${cover}" alt="" class="w-14 h-14 rounded-xl object-cover bg-white dark:bg-neutral-950 shrink-0"/>
          <div class="min-w-0 flex-1">
            <p class="text-[9px] font-extrabold uppercase tracking-wider text-instagram-rose">${checkoutEscape(account.game_type)}</p>
            <p class="text-sm font-bold leading-snug line-clamp-2">${checkoutEscape(account.title)}</p>
            <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Vendeur : ${checkoutEscape(account.seller_name || "MickaStore")}</p>
          </div>
          <span class="text-sm font-black text-instagram-blue shrink-0">${formatAr(account.price_ar)}</span>
        </div>`;
    })
    .join("");
}

export function renderOperators() {
  const container = document.getElementById("operator-list");
  if (!container) return;
  container.innerHTML = Object.entries(PAYMENT_OPERATORS)
    .map(
      ([key, operator]) => `
      <div class="operator-option flex items-center gap-3 p-3 rounded-xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 cursor-pointer hover:border-instagram-blue transition-all" data-operator="${key}">
        <img src="${operator.image}" alt="${operator.label}" class="w-10 h-10 rounded-xl object-contain shrink-0" loading="lazy"/>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-extrabold">${operator.label}</p>
          <p class="text-xs font-mono font-bold text-instagram-blue">${operator.number}</p>
          <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">${operator.holder}</p>
        </div>
        <button type="button" class="operator-copy-btn w-8 h-8 rounded-lg border border-instagram-border dark:border-neutral-800 flex items-center justify-center hover:border-instagram-blue hover:text-instagram-blue" data-copy="${encodeURIComponent(operator.number)}" title="Copier le numéro">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>
        <span class="operator-check w-5 h-5 rounded-full border-2 border-instagram-border dark:border-neutral-700 flex items-center justify-center shrink-0"></span>
      </div>`,
    )
    .join("");
  try {
    lucide.createIcons();
  } catch (e) {}
}

export function selectOperator(key) {
  CheckoutState.operator = key;
  document.querySelectorAll(".operator-option").forEach((el) => {
    const active = el.dataset.operator === key;
    el.classList.toggle("operator-selected", active);
    el.classList.toggle("border-instagram-blue", active);
    el.classList.toggle("bg-blue-50", active);
    el.classList.toggle("dark:bg-blue-950/20", active);
    const check = el.querySelector(".operator-check");
    if (check) {
      check.classList.toggle("border-instagram-blue", active);
      check.classList.toggle("bg-instagram-blue", active);
      check.innerHTML = active
        ? '<i data-lucide="check" class="w-3 h-3 text-white"></i>'
        : "";
    }
  });
  const label = document.getElementById("selected-operator-label");
  if (label) {
    const operator = PAYMENT_OPERATORS[key];
    label.innerHTML = operator
      ? `Transfert via<br><span class="text-instagram-blue font-extrabold">${operator.label}</span><br><span class="font-mono">${operator.number}</span>`
      : "Aucun opérateur";
  }
  try {
    lucide.createIcons();
  } catch (e) {}
}

export function updateTotal() {
  const totalEl = document.getElementById("checkout-total");
  if (totalEl) totalEl.textContent = formatAr(checkoutTotal());
}

export function earliestReservation() {
  const untils = CheckoutState.accounts
    .map((a) => a.reserved_until)
    .filter(Boolean);
  return untils.length ? Math.min(...untils) : 0;
}

export function updateCountdown() {
  const el = document.getElementById("checkout-countdown");
  if (!el) return;
  const until = earliestReservation();
  if (!until) return;
  const remaining = Math.max(0, until - Date.now());
  const m = Math.floor(remaining / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  el.textContent =
    String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  if (remaining <= 0) {
    el.textContent = "00:00";
    checkReservationState();
  }
}

export let backendExpiryPending = false;

async function pollBackendExpiry() {
  if (backendExpiryPending || CheckoutState.locked) return;
  if (!AccountStoreModel.backendEnabled()) return;
  backendExpiryPending = true;
  try {
    const released = await AccountStoreModel.expireBackendReservations();
    if (released) {
      await AccountStoreModel.hydrateBackendAccounts();
      checkReservationState();
    }
  } catch (error) {
    console.warn("Expiration Supabase des réservations impossible", error);
  } finally {
    backendExpiryPending = false;
  }
}

export function checkReservationState() {
  if (CheckoutState.locked) return;
  pollBackendExpiry();
  AccountStoreModel.expireReservations();
  const stillReserved = CheckoutState.accounts.filter((account) => {
    const fresh = AccountStoreModel.find(account.id);
    return fresh && fresh.status === "reserve";
  });
  if (stillReserved.length === CheckoutState.accounts.length) return;

  CheckoutState.accounts.forEach((account) => {
    const fresh = AccountStoreModel.find(account.id);
    if (!fresh || fresh.status !== "reserve")
      CartModel.removeAccountSilently(account.id);
  });
  CheckoutState.accounts = stillReserved;
  if (CheckoutState.accounts.length === 0) {
    CheckoutState.locked = true;
    document.getElementById("reservation-banner")?.classList.add("hidden");
    document.getElementById("reservation-expired")?.classList.remove("hidden");
    document.getElementById("checkout-bar")?.classList.add("hidden");
    document
      .getElementById("payment-form")
      ?.querySelectorAll("input, button, textarea")
      .forEach((el) => (el.disabled = true));
    checkoutToast("Réservation expirée — le compte est de nouveau en vente");
    try {
      lucide.createIcons();
    } catch (e) {}
    return;
  }
  renderAccounts();
  updateTotal();
  checkoutToast("Une réservation a expiré — panier mis à jour");
}

export function showPaymentError(message) {
  const errorEl = document.getElementById("payment-error");
  if (!errorEl) {
    checkoutToast(message);
    return;
  }
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
  errorEl.classList.add("flex");
  errorEl.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function clearPaymentError() {
  const errorEl = document.getElementById("payment-error");
  errorEl?.classList.add("hidden");
  errorEl?.classList.remove("flex");
}

export function resetSubmitButton() {
  const btn = document.getElementById("btn-submit-payment");
  if (!btn) return;
  btn.disabled = false;
  btn.innerHTML =
    '<i data-lucide="shield-check" class="w-4 h-4"></i> J\'AI EFFECTUÉ LE TRANSFERT';
  try {
    lucide.createIcons();
  } catch (e) {}
}

async function submitBackendPayments(payment, groupId, user) {
  const submitted = [];
  let error = null;
  for (const account of CheckoutState.accounts) {
    try {
      const proofPath = `${user.id}/${groupId}/${account.id}.jpg`;
      await MickaBackend.uploadFile(
        "account-proofs",
        proofPath,
        ImageUtil.dataUrlToBlob(payment.screenshot),
        { contentType: "image/jpeg" },
      );
      const tx = await TransactionStoreModel.submitBackend({
        account_id: account.id,
        payment_operator: payment.operator,
        buyer_phone: payment.phone,
        sms_reference: payment.reference,
        screenshot_url: proofPath,
      });
      submitted.push({ tx, account });
    } catch (err) {
      console.warn("Preuve ou paiement Supabase impossible", err);
      error = new Error(
        "Envoi de la preuve ou enregistrement du paiement impossible.",
      );
      break;
    }
  }
  return { submitted, error };
}

async function submitPayment() {
  if (CheckoutState.locked) return;
  clearPaymentError();
  const user = AuthModel.currentUser;
  if (!user) return;

  checkReservationState();
  if (CheckoutState.locked || CheckoutState.accounts.length === 0) {
    showPaymentError("Votre réservation a expiré. Retournez à la boutique.");
    return;
  }
  if (!CheckoutState.operator)
    return showPaymentError("Sélectionnez un opérateur de paiement.");
  const name = document.getElementById("buyer-name")?.value.trim() || "";
  const phone = document.getElementById("buyer-phone")?.value.trim() || "";
  const reference =
    document.getElementById("sms-reference")?.value.trim() || "";
  if (name.length < 3) return showPaymentError("Indiquez votre nom complet.");
  if (!/^0(32|33|34|37|38)\s?\d{2}\s?\d{3}\s?\d{2}$/.test(phone))
    return showPaymentError(
      "Numéro expéditeur invalide (format malgache attendu).",
    );
  if (reference.length < 4)
    return showPaymentError("Le code de référence SMS est obligatoire.");
  if (!CheckoutState.screenshot)
    return showPaymentError("Ajoutez la capture d'écran de votre ticket.");

  const btn = document.getElementById("btn-submit-payment");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML =
      '<i data-lucide="loader-circle" class="w-4 h-4 animate-spin"></i> Envoi en cours...';
    try {
      lucide.createIcons();
    } catch (e) {}
  }

  const payment = {
    operator: CheckoutState.operator,
    phone,
    reference,
    screenshot: CheckoutState.screenshot,
  };
  const groupId = storeUid("GRP");
  let submitted = [];
  let submitError = null;

  if (TransactionStoreModel.backendEnabled()) {
    const result = await submitBackendPayments(payment, groupId, user);
    submitted = result.submitted;
    submitError = result.error;
  } else {
    try {
      const created = TransactionStoreModel.createMany(
        CheckoutState.accounts.map((account) => ({
          group_id: groupId,
          buyer_id: user.id,
          buyer_name: name,
          account_id: account.id,
          seller_id: account.vender_id,
          account_title: account.title,
          price_ar: account.price_ar,
          payment_operator: payment.operator,
          buyer_phone: payment.phone,
          sms_reference: payment.reference,
          screenshot_url: payment.screenshot,
        })),
      );
      submitted = created.map((tx, index) => ({
        tx,
        account: CheckoutState.accounts[index],
      }));
    } catch (err) {
      submitError = err;
    }
  }

  if (submitted.length === 0) {
    resetSubmitButton();
    showPaymentError(
      submitError?.message ||
        "Enregistrement de la transaction impossible. Réessayez.",
    );
    return;
  }

  const backendMode = TransactionStoreModel.backendEnabled();
  submitted.forEach(({ tx, account }) => {
    CartModel.removeAccountSilently(account.id);
    if (!backendMode) {
      AccountStoreModel.markAwaitingValidation(account.id, user.id);
      MarketNotifications.paymentSubmitted(tx, account);
    }
  });
  Storage.save();

  if (backendMode) {
    try {
      await Promise.all([
        AccountStoreModel.hydrateBackendAccounts(),
        TransactionStoreModel.hydrateBackendTransactions(),
      ]);
    } catch (error) {
      console.warn("Actualisation Supabase indisponible", error);
    }
  }

  if (submitError) {
    const done = new Set(submitted.map((entry) => entry.account.id));
    CheckoutState.accounts = CheckoutState.accounts.filter(
      (account) => !done.has(account.id),
    );
    resetSubmitButton();
    renderAccounts();
    updateTotal();
    checkoutToast("Déclaration partielle — vérifiez votre historique");
    showPaymentError(
      submitError?.message ||
        "Certaines annonces n'ont pas pu être enregistrées. Réessayez pour les autres.",
    );
    return;
  }

  const created = submitted.map((entry) => entry.tx);
  CheckoutState.locked = true;

  document.getElementById("checkout-content")?.classList.add("hidden");
  document.getElementById("checkout-bar")?.classList.add("hidden");
  const success = document.getElementById("checkout-success");
  success?.classList.remove("hidden");
  const details = document.getElementById("success-details");
  if (details) {
    details.innerHTML = `
      <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Opérateur</span><span class="font-bold">${checkoutEscape(PAYMENT_OPERATORS[CheckoutState.operator].label)}</span></div>
      <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Montant</span><span class="font-bold text-instagram-blue">${formatAr(checkoutTotal())}</span></div>
      <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Référence SMS</span><span class="font-mono font-bold">${checkoutEscape(reference)}</span></div>
      <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Transaction(s)</span><span class="font-mono text-[10px] text-right">${created.map((t) => checkoutEscape(t.id)).join("<br>")}</span></div>
      <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Statut</span><span class="font-bold text-instagram-yellow">En attente de validation</span></div>`;
  }
  try {
    lucide.createIcons();
  } catch (e) {}
  checkoutToast("Déclaration envoyée — vérification en cours");
}

export function bindEvents() {
  const operatorList = document.getElementById("operator-list");
  operatorList?.addEventListener("click", async (e) => {
    const copyBtn = e.target.closest(".operator-copy-btn");
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(
          decodeURIComponent(copyBtn.dataset.copy || ""),
        );
        checkoutToast("Numéro copié");
      } catch (err) {
        checkoutToast("Copie impossible");
      }
      return;
    }
    const option = e.target.closest(".operator-option");
    if (option) selectOperator(option.dataset.operator);
  });

  document
    .getElementById("screenshot-input")
    ?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        checkoutToast("Fichier image requis");
        return;
      }
      try {
        CheckoutState.screenshot = await ImageUtil.compress(file, 1400, 0.75);
        const preview = document.getElementById("screenshot-preview");
        const img = document.getElementById("screenshot-img");
        if (img) img.src = CheckoutState.screenshot;
        preview?.classList.remove("hidden");
      } catch (err) {
        checkoutToast("Lecture de l'image impossible");
      }
    });

  document
    .getElementById("btn-remove-screenshot")
    ?.addEventListener("click", () => {
      CheckoutState.screenshot = "";
      const input = document.getElementById("screenshot-input");
      if (input) input.value = "";
      document.getElementById("screenshot-preview")?.classList.add("hidden");
    });

  document
    .getElementById("btn-submit-payment")
    ?.addEventListener("click", submitPayment);
  document.getElementById("payment-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    submitPayment();
  });
}

document.addEventListener("DOMContentLoaded", setupCheckout);

globalThis.CheckoutState = CheckoutState;
globalThis.checkoutToast = checkoutToast;
globalThis.checkoutEscape = checkoutEscape;
globalThis.checkoutTotal = checkoutTotal;
globalThis.renderAccounts = renderAccounts;
globalThis.renderOperators = renderOperators;
globalThis.selectOperator = selectOperator;
globalThis.updateTotal = updateTotal;
globalThis.earliestReservation = earliestReservation;
globalThis.updateCountdown = updateCountdown;
globalThis.backendExpiryPending = backendExpiryPending;
globalThis.checkReservationState = checkReservationState;
globalThis.showPaymentError = showPaymentError;
globalThis.clearPaymentError = clearPaymentError;
globalThis.resetSubmitButton = resetSubmitButton;
globalThis.bindEvents = bindEvents;
