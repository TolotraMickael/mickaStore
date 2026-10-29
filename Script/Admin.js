// @ts-nocheck

const AdminState = {
  tab: "moderation",
  revealTimers: {},
};

function adminToast(message) {
  const toast = document.getElementById("admin-toast");
  const msg = document.getElementById("admin-toast-message");
  if (!toast || !msg) return;
  msg.textContent = message;
  toast.classList.remove("opacity-0", "pointer-events-none");
  toast.classList.add("opacity-100");
  setTimeout(() => {
    toast.classList.add("opacity-0", "pointer-events-none");
    toast.classList.remove("opacity-100");
  }, 2800);
}

function adminEscape(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function adminInit() {
  if (window.__mickaAdminBooted) return;
  window.__mickaAdminBooted = true;
  if (window.Components) window.Components.mount();
  StoreModel.load();
  AuthModel.init();
  try { lucide.createIcons(); } catch (e) {}
  bindAdminEvents();
  window.addEventListener("storage", (event) => {
    if (!event.key) return;
    if ([AccountStoreModel.KEY, TransactionStoreModel.KEY, NotificationStoreModel.KEY, SmsStoreModel.KEY, AuditStoreModel.KEY].includes(event.key)) {
      StoreModel.load();
      renderAll();
    }
  });
  const session = AdminAuthModel.current();
  if (session) {
    showDashboard(session);
  } else {
    showLogin();
  }
  setInterval(() => {
    const dashboard = document.getElementById("admin-dashboard");
    if (dashboard && !dashboard.classList.contains("hidden") && !AdminAuthModel.current()) {
      showLogin();
      adminToast("Session administrateur expirée");
    }
  }, 30000);
}

function showLogin() {
  document.getElementById("admin-login")?.classList.remove("hidden");
  document.getElementById("admin-dashboard")?.classList.add("hidden");
  try { lucide.createIcons(); } catch (e) {}
}

function showDashboard(session) {
  document.getElementById("admin-login")?.classList.add("hidden");
  document.getElementById("admin-dashboard")?.classList.remove("hidden");
  const label = document.getElementById("admin-session-label");
  if (label) label.textContent = `${session.email} · session jusqu'à ${new Date(session.expires_at).toLocaleTimeString("fr-FR")}`;
  renderAll();
  try { lucide.createIcons(); } catch (e) {}
}

function bindAdminEvents() {
  document.getElementById("admin-login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("admin-email")?.value || "";
    const password = document.getElementById("admin-password")?.value || "";
    const errorEl = document.getElementById("admin-login-error");
    errorEl?.classList.add("hidden");
    errorEl?.classList.remove("flex");
    try {
      const session = AdminAuthModel.login(email, password);
      const pass = document.getElementById("admin-password");
      if (pass) pass.value = "";
      showDashboard(session);
      adminToast("Connexion administrateur réussie");
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message || "Connexion refusée.";
        errorEl.classList.remove("hidden");
        errorEl.classList.add("flex");
      }
    }
  });

  document.getElementById("toggle-admin-password")?.addEventListener("click", () => {
    const input = document.getElementById("admin-password");
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
    try { lucide.createIcons(); } catch (e) {}
  });

  document.getElementById("btn-admin-logout")?.addEventListener("click", () => {
    AdminAuthModel.logout();
    showLogin();
    adminToast("Session administrateur terminée");
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      AdminState.tab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
      document.getElementById("tab-" + AdminState.tab)?.classList.remove("hidden");
      renderActiveTab();
    });
  });

  document.getElementById("tab-moderation")?.addEventListener("click", (e) => {
    const reveal = e.target.closest(".admin-reveal-btn");
    if (reveal) {
      const account = AccountStoreModel.find(reveal.dataset.accountId);
      const box = document.getElementById(reveal.dataset.target);
      if (!account || !box) return;
      const isHidden = box.classList.contains("hidden");
      if (isHidden) {
        box.innerHTML = renderSecrets(account);
        box.classList.remove("hidden");
        AuditStoreModel.add("account_secrets_revealed", AdminAuthModel.current()?.email, { account_id: account.id });
        reveal.innerHTML = '<i data-lucide="eye-off" class="w-3.5 h-3.5"></i> Masquer les accès';
        clearTimeout(AdminState.revealTimers[account.id]);
        AdminState.revealTimers[account.id] = setTimeout(() => {
          box.innerHTML = "";
          box.classList.add("hidden");
          reveal.innerHTML = '<i data-lucide="eye" class="w-3.5 h-3.5"></i> Dévoiler les identifiants';
        }, 60000);
      } else {
        box.innerHTML = "";
        box.classList.add("hidden");
        reveal.innerHTML = '<i data-lucide="eye" class="w-3.5 h-3.5"></i> Dévoiler les identifiants';
      }
      try { lucide.createIcons(); } catch (err) {}
      return;
    }

    const gallery = e.target.closest(".admin-gallery-btn");
    if (gallery) {
      const account = AccountStoreModel.find(gallery.dataset.accountId);
      if (account) {
        const win = window.open("", "_blank");
        if (win) {
          win.document.write(`<title>Preuves — ${adminEscape(account.title)}</title><body style="margin:0;background:#111;color:#fff;font-family:sans-serif;padding:16px"><h2 style="font-size:16px">${adminEscape(account.title)}</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px">${(account.images_proof || []).map((src) => `<img src="${src}" style="width:100%;border-radius:12px"/>`).join("")}</div></body>`);
          win.document.close();
        }
      }
      return;
    }

    const publish = e.target.closest(".admin-publish-btn");
    if (publish) {
      const account = AccountStoreModel.publish(publish.dataset.accountId);
      if (!account) return;
      AuditStoreModel.add("account_published", AdminAuthModel.current()?.email, { account_id: account.id });
      NotificationStoreModel.add(
        account.vender_id,
        "account_published",
        "Annonce en ligne",
        `« ${account.title} » est maintenant visible dans la boutique.`,
        { account_id: account.id }
      );
      adminToast("Annonce publiée");
      renderAll();
      return;
    }

    const refuse = e.target.closest(".admin-refuse-btn");
    if (refuse) {
      const reason = prompt("Motif du refus (visible par le vendeur) :", "Identifiants non conformes ou compte invérifiable");
      if (reason === null) return;
      const account = AccountStoreModel.refuse(refuse.dataset.accountId, reason);
      if (!account) return;
      AuditStoreModel.add("account_refused", AdminAuthModel.current()?.email, { account_id: account.id, reason });
      NotificationStoreModel.add(
        account.vender_id,
        "account_rejected",
        "Annonce refusée",
        `« ${account.title} » n'a pas été publiée${reason ? " : " + reason : ""}.`,
        { account_id: account.id }
      );
      adminToast("Annonce refusée");
      renderAll();
      return;
    }

    const copy = e.target.closest(".admin-copy-btn");
    if (copy) {
      navigator.clipboard.writeText(decodeURIComponent(copy.dataset.copy || "")).then(
        () => adminToast("Copié"),
        () => adminToast("Copie impossible")
      );
    }
  });

  document.getElementById("tab-payments")?.addEventListener("click", (e) => {
    const validate = e.target.closest(".admin-validate-btn");
    if (validate) {
      const tx = TransactionStoreModel.find(validate.dataset.txId);
      if (!tx) return;
      const account = AccountStoreModel.find(tx.account_id);
      TransactionStoreModel.validate(tx.id);
      if (account) AccountStoreModel.markSold(account.id);
      AuditStoreModel.add("payment_validated", AdminAuthModel.current()?.email, { transaction_id: tx.id, account_id: tx.account_id, amount: tx.price_ar });
      if (account) {
        NotificationStoreModel.add(
          tx.buyer_id,
          "payment_validated",
          "Accès disponibles !",
          `Paiement validé pour « ${account.title} ». Vos identifiants secrets sont disponibles dans l'historique.`,
          { transaction_id: tx.id, account_id: account.id }
        );
        NotificationStoreModel.add(
          account.vender_id,
          "account_sold",
          "Votre compte a été vendu",
          `« ${account.title} » a été vendu. Votre transfert Mobile Money de ${formatAr(tx.price_ar)} est en cours d'envoi.`,
          { transaction_id: tx.id, account_id: account.id }
        );
        if (account.seller_phone) {
          SmsStoreModel.send(
            account.seller_phone,
            `MickaStore : Votre compte a été validé et vendu. Votre transfert Mobile Money de ${formatAr(tx.price_ar)} est en cours d'envoi.`,
            "seller_sale",
            tx.id
          );
        }
      }
      adminToast("Paiement validé — accès libérés");
      renderAll();
      return;
    }

    const reject = e.target.closest(".admin-reject-btn");
    if (reject) {
      const reason = prompt("Motif du rejet :", "Référence ou capture non conforme");
      if (reason === null) return;
      const tx = TransactionStoreModel.find(reject.dataset.txId);
      if (!tx) return;
      const account = AccountStoreModel.find(tx.account_id);
      TransactionStoreModel.reject(tx.id, reason);
      if (account && account.status === "reserve" && account.awaiting_validation) {
        AccountStoreModel.reopen(account.id);
      }
      AuditStoreModel.add("payment_rejected", AdminAuthModel.current()?.email, { transaction_id: tx.id, account_id: tx.account_id, reason });
      NotificationStoreModel.add(
        tx.buyer_id,
        "payment_rejected",
        "Paiement rejeté",
        `Votre paiement pour « ${tx.account_title} » a été rejeté${reason ? " : " + reason : ""}. Contactez le support.`,
        { transaction_id: tx.id }
      );
      SmsStoreModel.send(
        tx.buyer_phone || "acheteur",
        "MickaStore : Référence de paiement invalide. Votre commande a été rejetée. Contactez le support.",
        "buyer_rejection",
        tx.id
      );
      adminToast("Paiement rejeté — compte remis en vente");
      renderAll();
      return;
    }

    const img = e.target.closest(".admin-proof-btn");
    if (img) {
      const tx = TransactionStoreModel.find(img.dataset.txId);
      if (tx?.screenshot_url) {
        const win = window.open("", "_blank");
        if (win) {
          win.document.write(`<title>Ticket ${adminEscape(tx.id)}</title><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${tx.screenshot_url}" style="max-width:100%;max-height:100vh"/></body>`);
          win.document.close();
        }
      }
    }
  });
}

function renderSecrets(account) {
  const row = (label, value, mono = false) => `
    <div class="flex items-center justify-between gap-2">
      <span class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">${label}</span>
      <button class="admin-copy-btn text-[11px] font-bold text-right truncate max-w-[65%] ${mono ? "font-mono" : ""} hover:text-instagram-blue" data-copy="${encodeURIComponent(value || "")}" title="Copier">${adminEscape(value || "-")}</button>
    </div>`;
  return `
    <div class="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 p-3 space-y-1.5">
      <p class="text-[10px] font-extrabold uppercase tracking-wider text-instagram-red flex items-center gap-1 mb-1"><i data-lucide="lock-open" class="w-3 h-3"></i> Identifiants secrets</p>
      ${row("Méthode", account.login_method)}
      ${row("Email principal", account.account_email)}
      ${row("Mot de passe", account.account_password, true)}
      ${row("Email récupération", account.recovery_email)}
      ${row("Email secours", account.backup_email)}
      <p class="text-[9px] text-instagram-textSecondary dark:text-neutral-500 pt-1">Masquage automatique après 60 secondes.</p>
    </div>`;
}

function renderAll() {
  renderStats();
  renderActiveTab();
  try { lucide.createIcons(); } catch (e) {}
}

function renderStats() {
  const moderation = AccountStoreModel.pendingModeration().length;
  const payments = TransactionStoreModel.pending().length;
  const online = AccountStoreModel.accounts.filter((a) => a.status === "en_ligne").length;
  const revenue = TransactionStoreModel.transactions.filter((t) => t.status === "valide").reduce((sum, t) => sum + Number(t.price_ar || 0), 0);
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set("stat-moderation", moderation);
  set("stat-payments", payments);
  set("stat-online", online);
  set("stat-revenue", formatAr(revenue));
}

function renderActiveTab() {
  if (AdminState.tab === "moderation") renderModeration();
  if (AdminState.tab === "payments") renderPayments();
  if (AdminState.tab === "audit") renderAudit();
  if (AdminState.tab === "sms") renderSms();
  try { lucide.createIcons(); } catch (e) {}
}

function renderModeration() {
  const container = document.getElementById("tab-moderation");
  if (!container) return;
  const accounts = AccountStoreModel.pendingModeration().sort((a, b) => b.created_at - a.created_at);
  if (accounts.length === 0) {
    container.innerHTML = emptyState("package-check", "Aucune annonce à modérer");
    return;
  }
  container.innerHTML = accounts
    .map((account) => {
      const cover = account.images_proof?.[0] || gameCoverFor(account.game_type);
      const target = "secrets-" + account.id;
      return `
        <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
          <div class="flex gap-3 p-3">
            <img src="${cover}" alt="" class="w-20 h-20 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-950 shrink-0"/>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <span class="inline-flex px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${account.game_type.toLowerCase().includes("pubg") ? "bg-orange-500" : "bg-rose-500"} text-white">${adminEscape(account.game_type)}</span>
                  <h3 class="text-sm font-extrabold leading-snug mt-1">${adminEscape(account.title)}</h3>
                </div>
                <span class="text-sm font-black text-instagram-blue shrink-0">${formatAr(account.price_ar)}</span>
              </div>
              <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 mt-1">Vendeur : ${adminEscape(account.seller_name)} · ${adminEscape(account.seller_phone || "-")}</p>
              <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Déposé le ${formatDate(account.created_at)} · ${account.images_proof?.length || 0} preuve(s)</p>
            </div>
          </div>
          <div class="px-3 pb-2">
            <p class="text-xs text-instagram-textSecondary dark:text-neutral-300 line-clamp-3 whitespace-pre-line">${adminEscape(account.description)}</p>
          </div>
          <div class="flex flex-wrap gap-2 px-3 pb-3">
            <button class="admin-reveal-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-[11px] font-bold hover:border-instagram-red hover:text-instagram-red transition-colors" data-account-id="${account.id}" data-target="${target}">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i> Dévoiler les identifiants
            </button>
            <button class="admin-gallery-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-[11px] font-bold hover:border-instagram-blue hover:text-instagram-blue" data-account-id="${account.id}">
              <i data-lucide="images" class="w-3.5 h-3.5"></i> Preuves (${account.images_proof?.length || 0})
            </button>
            <button class="admin-publish-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-instagram-green text-white text-[11px] font-bold" data-account-id="${account.id}">
              <i data-lucide="badge-check" class="w-3.5 h-3.5"></i> Publier
            </button>
            <button class="admin-refuse-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-instagram-red text-white text-[11px] font-bold" data-account-id="${account.id}">
              <i data-lucide="x" class="w-3.5 h-3.5"></i> Refuser
            </button>
          </div>
          <div id="${target}" class="hidden px-3 pb-3"></div>
        </div>`;
    })
    .join("");
}

function renderPayments() {
  const container = document.getElementById("tab-payments");
  if (!container) return;
  const transactions = [...TransactionStoreModel.transactions].sort((a, b) => b.created_at - a.created_at);
  if (transactions.length === 0) {
    container.innerHTML = emptyState("receipt", "Aucune transaction pour le moment");
    return;
  }
  container.innerHTML = transactions
    .map((tx) => {
      const account = AccountStoreModel.find(tx.account_id);
      const statusMap = {
        en_attente: "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow border-yellow-200 dark:border-yellow-900",
        valide: "bg-green-50 dark:bg-green-950/30 text-instagram-green border-green-200 dark:border-green-900",
        rejete: "bg-red-50 dark:bg-red-950/30 text-instagram-red border-red-200 dark:border-red-900",
      };
      const statusText = { en_attente: "En attente", valide: "Validé", rejete: "Rejeté" }[tx.status];
      return `
        <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
          <div class="flex items-center justify-between gap-2 p-3 border-b border-instagram-border dark:border-neutral-800">
            <div class="min-w-0">
              <p class="text-sm font-extrabold truncate">${adminEscape(tx.account_title || "Compte")}</p>
              <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 font-mono">${adminEscape(tx.id)}</p>
            </div>
            <span class="px-2 py-1 rounded-lg border text-[10px] font-bold shrink-0 ${statusMap[tx.status]}">${statusText}</span>
          </div>
          <div class="p-3 grid grid-cols-2 gap-2 text-xs">
            <div><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Acheteur</p><p class="font-bold truncate">${adminEscape(tx.buyer_name || "-")}</p></div>
            <div><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Téléphone</p><p class="font-bold font-mono">${adminEscape(tx.buyer_phone || "-")}</p></div>
            <div><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Opérateur</p><p class="font-bold">${adminEscape(tx.payment_operator || "-")}</p></div>
            <div><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Montant</p><p class="font-black text-instagram-blue">${formatAr(tx.price_ar)}</p></div>
            <div class="col-span-2"><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Référence SMS</p><p class="font-bold font-mono">${adminEscape(tx.sms_reference || "-")}</p></div>
            <div class="col-span-2"><p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Date</p><p class="font-semibold">${formatDate(tx.created_at)}</p></div>
          </div>
          <div class="flex flex-wrap gap-2 px-3 pb-3">
            ${tx.screenshot_url ? `<button class="admin-proof-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-[11px] font-bold hover:border-instagram-blue hover:text-instagram-blue" data-tx-id="${tx.id}"><i data-lucide="image" class="w-3.5 h-3.5"></i> Voir le ticket</button>` : ""}
            ${tx.status === "en_attente" ? `
              <button class="admin-validate-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-instagram-green text-white text-[11px] font-bold" data-tx-id="${tx.id}"><i data-lucide="check" class="w-3.5 h-3.5"></i> Valider</button>
              <button class="admin-reject-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-instagram-red text-white text-[11px] font-bold" data-tx-id="${tx.id}"><i data-lucide="x" class="w-3.5 h-3.5"></i> Rejeter</button>
            ` : ""}
          </div>
          ${tx.status === "valide" ? `<p class="px-3 pb-3 text-[11px] font-semibold text-green-700 dark:text-green-400 flex items-center gap-1.5"><i data-lucide="unlock" class="w-3.5 h-3.5"></i> Accès secrets libérés à l'acheteur · Vendeur ${account ? adminEscape(account.seller_name) : "-"} à payer ${account ? adminEscape(account.seller_phone || "-") : ""}</p>` : ""}
          ${tx.status === "rejete" ? `<p class="px-3 pb-3 text-[11px] font-semibold text-instagram-red">Motif : ${adminEscape(tx.rejection_reason || "-")}</p>` : ""}
        </div>`;
    })
    .join("");
}

function renderAudit() {
  const container = document.getElementById("tab-audit");
  if (!container) return;
  const entries = AuditStoreModel.all();
  const labels = {
    admin_login_success: { text: "Connexion admin réussie", color: "bg-green-50 dark:bg-green-950/30 text-instagram-green border-green-200 dark:border-green-900" },
    admin_login_failed: { text: "Tentative de connexion échouée", color: "bg-red-50 dark:bg-red-950/30 text-instagram-red border-red-200 dark:border-red-900" },
    admin_logout: { text: "Déconnexion admin", color: "bg-neutral-100 dark:bg-neutral-800 text-instagram-textSecondary dark:text-neutral-400 border-instagram-border dark:border-neutral-700" },
    admin_session_expired: { text: "Session expirée", color: "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow border-yellow-200 dark:border-yellow-900" },
    account_secrets_revealed: { text: "Identifiants dévoilés", color: "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow border-yellow-200 dark:border-yellow-900" },
    account_published: { text: "Annonce publiée", color: "bg-green-50 dark:bg-green-950/30 text-instagram-green border-green-200 dark:border-green-900" },
    account_refused: { text: "Annonce refusée", color: "bg-red-50 dark:bg-red-950/30 text-instagram-red border-red-200 dark:border-red-900" },
    payment_validated: { text: "Paiement validé", color: "bg-green-50 dark:bg-green-950/30 text-instagram-green border-green-200 dark:border-green-900" },
    payment_rejected: { text: "Paiement rejeté", color: "bg-red-50 dark:bg-red-950/30 text-instagram-red border-red-200 dark:border-red-900" },
  };
  if (entries.length === 0) {
    container.innerHTML = emptyState("shield-check", "Aucun événement de sécurité");
    return;
  }
  container.innerHTML = `
    <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden divide-y divide-instagram-border dark:divide-neutral-800">
      ${entries.map((entry) => {
        const label = labels[entry.action] || { text: entry.action, color: "bg-neutral-100 dark:bg-neutral-800 border-instagram-border dark:border-neutral-700" };
        return `
          <div class="flex items-start gap-3 p-3">
            <div class="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${label.color}"><i data-lucide="activity" class="w-4 h-4"></i></div>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs font-extrabold">${adminEscape(label.text)}</p>
                <span class="text-[9px] text-instagram-textSecondary dark:text-neutral-500 shrink-0">${formatDate(entry.created_at)}</span>
              </div>
              <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 mt-0.5">${adminEscape(entry.email)}</p>
              <p class="text-[9px] text-instagram-textSecondary dark:text-neutral-500 font-mono mt-0.5 break-all">${adminEscape(JSON.stringify(entry.details || {}))}</p>
            </div>
          </div>`;
      }).join("")}
    </div>`;
}

function renderSms() {
  const container = document.getElementById("tab-sms");
  if (!container) return;
  const messages = SmsStoreModel.all();
  if (messages.length === 0) {
    container.innerHTML = emptyState("message-square", "Aucun SMS simulé pour le moment");
    return;
  }
  const kinds = {
    admin_transaction: "Alerte admin — transaction",
    admin_moderation: "Alerte admin — modération",
    seller_sale: "Vendeur — compte vendu",
    buyer_rejection: "Acheteur — paiement rejeté",
    info: "Information",
  };
  container.innerHTML = messages
    .map((sms) => `
      <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-instagram-purple">${adminEscape(kinds[sms.kind] || sms.kind)}</span>
          <span class="text-[9px] text-instagram-textSecondary dark:text-neutral-500">${formatDate(sms.created_at)}</span>
        </div>
        <p class="text-[11px] font-bold font-mono text-instagram-blue mb-1">${adminEscape(sms.to)}</p>
        <p class="text-xs text-instagram-textSecondary dark:text-neutral-300 leading-relaxed">${adminEscape(sms.message)}</p>
      </div>`)
    .join("");
}

function emptyState(icon, text) {
  return `
    <div class="text-center py-12 text-instagram-textSecondary dark:text-neutral-400">
      <i data-lucide="${icon}" class="w-12 h-12 mx-auto mb-2 opacity-40"></i>
      <p class="text-sm font-semibold">${text}</p>
    </div>`;
}

document.addEventListener("DOMContentLoaded", adminInit);
