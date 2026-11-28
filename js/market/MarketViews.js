// @ts-nocheck

export class AccountsView {
  static statusBadge(status) {
    const map = {
      en_ligne: "bg-green-50 dark:bg-green-950/30 text-instagram-green border-green-200 dark:border-green-900",
      reserve: "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow border-yellow-200 dark:border-yellow-900",
      vendu: "bg-blue-50 dark:bg-blue-950/30 text-instagram-blue border-blue-200 dark:border-blue-900",
      en_attente: "bg-neutral-100 dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 border-instagram-border dark:border-neutral-800",
      rejete: "bg-red-50 dark:bg-red-950/30 text-instagram-red border-red-200 dark:border-red-900",
    };
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-lg border text-[10px] font-bold ${map[status] || map.en_attente}">${statusLabelFor(status)}</span>`;
  }

  static countdownText(until) {
    if (!until) return "En validation";
    const remaining = Math.max(0, until - Date.now());
    const m = Math.floor(remaining / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  static render() {
    const grid = document.getElementById("accounts-grid");
    if (!grid) return;
    const accounts = AccountStoreModel.online().sort((a, b) => b.created_at - a.created_at);
    const search = (document.getElementById("accounts-search")?.value || "").toLowerCase().trim();
    const filtered = accounts.filter(
      (a) => !search || a.title.toLowerCase().includes(search) || a.game_type.toLowerCase().includes(search)
    );
    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-12 text-instagram-textSecondary dark:text-neutral-400">
          <i data-lucide="package-open" class="w-12 h-12 mx-auto mb-2 opacity-50"></i>
          <p class="text-sm font-semibold">Aucun compte disponible</p>
          <p class="text-xs mt-1">Revenez plus tard ou publiez votre propre compte.</p>
        </div>`;
      try { lucide.createIcons(); } catch (e) {}
      return;
    }
    grid.innerHTML = filtered
      .map((account) => {
        const cover = account.images_proof?.[0] || gameCoverFor(account.game_type);
        const isPubg = account.game_type.toLowerCase().includes("pubg");
        const wa = whatsappLink(
          `Bonjour MickaStore, je veux commander ${account.title} (${formatAr(account.price_ar)}) via MVola/Orange Money/Airtel Money.`,
        );
        return `
          <div class="account-card group bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden hover:border-instagram-blue hover:shadow-lg transition-all cursor-pointer animate-scale-in" data-account-id="${escapeHtml(account.id)}">
            <div class="relative aspect-[4/3] bg-gradient-to-br from-neutral-100 to-neutral-200 dark:from-neutral-900 dark:to-neutral-950 overflow-hidden">
              <img src="${escapeHtml(cover)}" alt="${escapeHtml(account.title)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
              <span class="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${isPubg ? "bg-orange-500" : "bg-rose-500"} text-white">${escapeHtml(account.game_type)}</span>
              <span class="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/70 backdrop-blur text-white text-[10px] font-bold">${account.images_proof?.length || 0} preuve(s)</span>
            </div>
            <div class="p-3">
              <h3 class="text-sm font-extrabold leading-snug line-clamp-2 mb-2 min-h-[2.5rem]">${escapeHtml(account.title)}</h3>
              <div class="flex items-end justify-between gap-2">
                <div>
                  <p class="text-lg font-black text-instagram-blue leading-none">${formatAr(account.price_ar)}</p>
                   <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 mt-1">Vendeur : ${escapeHtml(account.seller_name || "MickaStore")}</p>
                   ${wa ? `<a href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer" data-whatsapp-account="${escapeHtml(account.id)}" class="mt-1 inline-flex items-center gap-1 rounded-lg bg-green-50 dark:bg-green-950/30 px-2 py-1 text-[10px] font-bold text-green-700 dark:text-green-400"><i data-lucide="message-circle" class="w-3 h-3"></i> Commander</a>` : ""}
                </div>
                <span class="w-8 h-8 rounded-full bg-instagram-blue/10 text-instagram-blue flex items-center justify-center group-hover:bg-instagram-blue group-hover:text-white transition-colors">
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </span>
              </div>
            </div>
          </div>`;
      })
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }

  static renderSellerList() {
    const container = document.getElementById("seller-accounts-list");
    if (!container) return;
    const user = AuthModel.currentUser;
    if (!user) {
      container.innerHTML = `<div class="text-center py-10 text-sm text-instagram-textSecondary dark:text-neutral-400">Connectez-vous pour voir vos annonces.</div>`;
      return;
    }
    const accounts = AccountStoreModel.forSeller(user.id).sort((a, b) => b.created_at - a.created_at);
    if (accounts.length === 0) {
      container.innerHTML = `
        <div class="text-center py-10 text-instagram-textSecondary dark:text-neutral-400">
          <i data-lucide="tag" class="w-10 h-10 mx-auto mb-2 opacity-50"></i>
          <p class="text-sm font-semibold">Aucune annonce</p>
          <p class="text-xs mt-1">Publiez votre premier compte pour commencer.</p>
        </div>`;
      try { lucide.createIcons(); } catch (e) {}
      return;
    }
    container.innerHTML = accounts
      .map((account) => {
        const soldTx = TransactionStoreModel.transactions.find(
          (t) => t.account_id === account.id && t.status === "valide"
        );
        return `
          <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3 space-y-2">
            <div class="flex items-start gap-3">
              <img src="${escapeHtml(account.images_proof?.[0] || gameCoverFor(account.game_type))}" alt="" class="w-14 h-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-900 shrink-0"/>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-extrabold truncate">${escapeHtml(account.title)}</p>
                <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">${escapeHtml(account.game_type)} · ${formatDate(account.created_at)}</p>
                <div class="flex items-center gap-2 mt-1 flex-wrap">
                  ${this.statusBadge(account.status)}
                  <span class="text-sm font-black text-instagram-blue">${formatAr(account.price_ar)}</span>
                </div>
              </div>
            </div>
            ${account.status === "vendu" && soldTx ? `<p class="text-[11px] px-3 py-2 rounded-xl bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 font-semibold flex items-center gap-2"><i data-lucide="wallet" class="w-3.5 h-3.5"></i> Vendu — transfert Mobile Money en cours vers ${escapeHtml(account.seller_phone || "votre numéro")}</p>` : ""}
            ${account.status === "rejete" ? `<p class="text-[11px] px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 text-instagram-red font-semibold">Annonce refusée${account.rejection_reason ? " : " + escapeHtml(account.rejection_reason) : ""}</p>` : ""}
            ${account.status === "en_attente" ? `<p class="text-[11px] text-instagram-textSecondary dark:text-neutral-400 px-1">En cours de vérification par l'administrateur (identifiants testés en jeu).</p>` : ""}
          </div>`;
      })
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }

  static openDetail(accountId) {
    const account = AccountStoreModel.find(accountId);
    const body = document.getElementById("account-modal-body");
    const modal = document.getElementById("account-modal");
    if (!account || !body || !modal) return;
    const images = account.images_proof?.length ? account.images_proof : [gameCoverFor(account.game_type)];
    const isPubg = account.game_type.toLowerCase().includes("pubg");
    const reserveBtn =
      account.status === "en_ligne"
        ? `<button id="btn-reserve-account" class="w-full py-3 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-instagram-rose/30 transition-all"><i data-lucide="timer-reset" class="w-4 h-4"></i> Réserver 15 minutes</button>`
        : `<div class="w-full py-3 rounded-xl bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-900 text-instagram-yellow text-sm font-bold text-center">${statusLabelFor(account.status)}</div>`;
    body.innerHTML = `
      <div class="relative aspect-video bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
        <img id="account-modal-main-image" src="${escapeHtml(images[0])}" alt="${escapeHtml(account.title)}" class="w-full h-full object-cover"/>
        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider ${isPubg ? "bg-orange-500" : "bg-rose-500"} text-white">${escapeHtml(account.game_type)}</span>
      </div>
      <div class="p-4 space-y-4">
        ${images.length > 1 ? `<div class="flex gap-2 overflow-x-auto pb-1">
          ${images.slice(0, 12).map((src, i) => `<button class="account-thumb w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 ${i === 0 ? "border-instagram-blue" : "border-transparent"}" data-account-image="${escapeHtml(src)}"><img src="${escapeHtml(src)}" alt="" class="w-full h-full object-cover"/></button>`).join("")}
        </div>` : ""}
        <div>
          <h3 class="text-lg font-black leading-snug mb-1">${escapeHtml(account.title)}</h3>
          <div class="flex items-center gap-2 flex-wrap">
            ${this.statusBadge(account.status)}
            <span class="text-2xl font-black text-instagram-blue">${formatAr(account.price_ar)}</span>
          </div>
        </div>
        <div class="rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 p-3">
          <p class="text-xs font-bold mb-1 flex items-center gap-1.5"><i data-lucide="align-left" class="w-3.5 h-3.5"></i> Description</p>
          <p class="text-sm text-instagram-textSecondary dark:text-neutral-300 whitespace-pre-line">${escapeHtml(account.description)}</p>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-xl border border-instagram-border dark:border-neutral-800 p-2.5">
            <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Vendeur</p>
            <p class="font-bold truncate">${escapeHtml(account.seller_name || "MickaStore")}</p>
          </div>
          <div class="rounded-xl border border-instagram-border dark:border-neutral-800 p-2.5">
            <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Preuves</p>
            <p class="font-bold">${account.images_proof?.length || 0} image(s)</p>
          </div>
        </div>
        <div class="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-3 flex items-start gap-2">
          <i data-lucide="shield-check" class="w-4 h-4 text-instagram-blue shrink-0 mt-0.5"></i>
          <p class="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
            Paiement sécurisé par MickaStore. Les accès secrets sont vérifiés par l'administrateur puis libérés après validation du paiement.
          </p>
        </div>
        ${account.status === "reserve" && account.reserved_until ? `<div class="rounded-xl border border-yellow-200 dark:border-yellow-900 bg-yellow-50 dark:bg-yellow-950/30 p-3 text-center"><p class="text-[11px] font-semibold text-instagram-yellow">Réservé temporairement</p><p class="text-2xl font-black text-instagram-yellow js-account-countdown" data-until="${account.reserved_until}">${this.countdownText(account.reserved_until)}</p></div>` : ""}
        ${reserveBtn}
      </div>`;
    modal.dataset.accountId = account.id;
    ModalAnimation.open(modal);
    document.body.style.overflow = "hidden";
    try { lucide.createIcons(); } catch (e) {}
  }

  static closeDetail() {
    document.getElementById("account-modal")?.classList.add("hidden");
    document.body.style.overflow = "";
  }

  static renderNotifications() {
    const list = document.getElementById("notifications-list");
    if (!list) return;
    const user = AuthModel.currentUser;
    if (!user) {
      list.innerHTML = `<div class="text-center py-10 text-sm text-instagram-textSecondary dark:text-neutral-400">Connectez-vous pour voir vos notifications.</div>`;
      return;
    }
    const notifications = NotificationStoreModel.forUser(user.id);
    if (notifications.length === 0) {
      list.innerHTML = `
        <div class="text-center py-12 text-instagram-textSecondary dark:text-neutral-400">
          <i data-lucide="bell-off" class="w-10 h-10 mx-auto mb-2 opacity-50"></i>
          <p class="text-sm font-semibold">Aucune notification</p>
        </div>`;
      try { lucide.createIcons(); } catch (e) {}
      return;
    }
    const icons = {
      account_published: "badge-check",
      account_sold: "wallet",
      payment_pending: "clock",
      payment_validated: "unlock",
      payment_rejected: "alert-triangle",
    };
    list.innerHTML = notifications
      .map((n) => {
        const icon = icons[n.type] || "bell";
        return `
          <div class="notification-item flex gap-3 p-3 rounded-xl border ${n.read ? "border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950" : "border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20"}" data-notification-id="${n.id}">
            <div class="w-9 h-9 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange text-white flex items-center justify-center shrink-0">
              <i data-lucide="${icon}" class="w-4 h-4"></i>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs font-extrabold">${escapeHtml(n.title)}</p>
                ${!n.read ? '<span class="w-2 h-2 rounded-full bg-instagram-rose shrink-0 mt-1"></span>' : ""}
              </div>
              <p class="text-[11px] text-instagram-textSecondary dark:text-neutral-400 mt-0.5 leading-relaxed">${escapeHtml(n.message)}</p>
              <p class="text-[9px] text-instagram-textSecondary dark:text-neutral-500 mt-1">${formatDate(n.created_at)}</p>
            </div>
          </div>`;
      })
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }

  static updateNotificationBadge() {
    const badge = document.getElementById("nav-notif-badge");
    if (!badge) return;
    const user = AuthModel.currentUser;
    const count = user ? NotificationStoreModel.unreadCount(user.id) : 0;
    if (count > 0) {
      badge.textContent = count > 9 ? "9+" : count;
      badge.classList.remove("hidden");
      badge.classList.add("flex");
    } else {
      badge.classList.add("hidden");
      badge.classList.remove("flex");
    }
  }
}

export class SellView {
  static previewImages(images) {
    const container = document.getElementById("sell-images-preview");
    const count = document.getElementById("sell-images-count");
    if (count) count.textContent = `${images.length}/50`;
    if (!container) return;
    container.innerHTML = images
      .map(
        (src, i) => `
        <div class="relative w-16 h-16 rounded-xl overflow-hidden border border-instagram-border dark:border-neutral-800">
          <img src="${escapeHtml(src)}" alt="" class="w-full h-full object-cover"/>
          <button type="button" class="sell-remove-image absolute top-0 right-0 w-5 h-5 rounded-bl-lg bg-black/70 text-white flex items-center justify-center" data-index="${i}">
            <i data-lucide="x" class="w-3 h-3"></i>
          </button>
        </div>`
      )
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }

  static reset(sellImages) {
    if (sellImages) sellImages.length = 0;
    document.getElementById("sell-form")?.reset();
    this.previewImages([]);
    const formError = document.getElementById("sell-error");
    formError?.classList.add("hidden");
    formError?.classList.remove("flex");
    document.querySelectorAll("#sell-form .input-invalid").forEach((el) => el.classList.remove("input-invalid"));
    document.querySelectorAll("#sell-form .sell-field-error").forEach((el) => {
      el.textContent = "";
      el.classList.add("hidden");
    });
  }
}

console.log("MarketViews loaded");

globalThis.AccountsView = AccountsView;
globalThis.SellView = SellView;
