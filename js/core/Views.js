// @ts-nocheck

export class HeaderView {
  static render() {
    const balAr = document.getElementById("balance-ar");
    const balDia = document.getElementById("balance-diamonds");
    const profileDia = document.getElementById("profile-diamonds");
    if (balAr)
      balAr.textContent = AuthModel.currentUser
        ? UserModel.balanceAr.toLocaleString("fr-FR")
        : "0";
    if (balDia)
      balDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    if (profileDia)
      profileDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    this.updateCartBadge();
    this.updateHistoryBadge();
    if (typeof AccountsView !== "undefined")
      AccountsView.updateNotificationBadge();
  }
  static updateCartBadge() {
    const navBadge = document.getElementById("nav-cart-badge");
    if (navBadge) {
      if (CartModel.count > 0) {
        navBadge.textContent = CartModel.count > 9 ? "9+" : CartModel.count;
        navBadge.classList.remove("hidden");
        navBadge.classList.add("flex");
      } else {
        navBadge.classList.add("hidden");
        navBadge.classList.remove("flex");
      }
    }
  }
  static updateHistoryBadge() {
    const badge = document.getElementById("nav-history-badge");
    if (!badge) return;
    const pending = OrderStoreModel.orders.filter(
      (o) => o.status === "pending",
    ).length;
    if (pending > 0) {
      badge.textContent = pending > 9 ? "9+" : pending;
      badge.classList.remove("hidden");
      badge.classList.add("flex");
    } else {
      badge.classList.add("hidden");
      badge.classList.remove("flex");
    }
  }
}

export class HomeView {
  static games = [];
  static showAllGames = false;
  static visibleGamesLimit = 10;

  static render(games) {
    const grid = document.getElementById("games-grid");
    if (!grid) return;
    this.games = games;
    const showMore = document.getElementById("games-show-more");
    if (games.length === 0) {
      grid.innerHTML = `<div class="col-span-full text-center py-10 text-instagram-textSecondary dark:text-neutral-400"><p class="text-sm">Aucun jeu trouvé</p></div>`;
      if (showMore) showMore.hidden = true;
      try {
        lucide.createIcons();
      } catch (e) {}
      return;
    }
    const visibleGames = this.showAllGames
      ? games
      : games.slice(0, this.visibleGamesLimit);
    grid.innerHTML = visibleGames
      .map((game) => {
        const wa = whatsappLink(
          `Bonjour MickaStore, je veux recharger ${game.name} pour l'ID [UID] via MVola/Orange Money/Airtel Money.`,
        );
        return `
            <div class="game-card group relative bg-white dark:bg-neutral-800 rounded-2xl overflow-hidden border border-instagram-border dark:border-neutral-800 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-white/5 hover:border-instagram-blue dark:hover:border-instagram-blue animate-scale-in" data-game-id="${game.id}">
                <div class="relative aspect-square bg-gradient-to-br from-instagram-bgSecondary to-white dark:from-neutral-900 dark:to-neutral-950 flex items-center justify-center overflow-hidden">
                    <img src="${game.image}" alt="${game.name}" loading="lazy" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(game.name)}&background=0095F6&color=fff&size=200'"/>
                    <div class="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300">
                        <i data-lucide="arrow-right" class="w-4 h-4 text-white"></i>
                    </div>
                </div>
                <div class="p-2.5">
                    <h3 class="text-xs font-bold truncate mb-1">${game.name}</h3>
                    <div class="flex items-center gap-1 text-[10px] text-instagram-textSecondary dark:text-neutral-400">
                        <span class="w-1.5 h-1.5 rounded-full bg-instagram-green"></span>
                        <span>Recharge ${game.currency}</span>
                    </div>
                    ${wa ? `<a href="${escapeHtml(wa)}" target="_blank" rel="noopener noreferrer" data-whatsapp-game="${escapeHtml(game.id)}" class="mt-2 inline-flex items-center gap-1 rounded-lg bg-green-50 dark:bg-green-950/30 px-2 py-1 text-[10px] font-bold text-green-700 dark:text-green-400"><i data-lucide="message-circle" class="w-3 h-3"></i> Commander</a>` : ""}
                </div>
            </div>
        `;
      })
      .join("");
    if (showMore) {
      const hasMore = games.length > visibleGames.length;
      showMore.hidden = !hasMore;
      showMore.innerHTML = this.showAllGames
        ? 'Afficher moins <i data-lucide="chevron-up"></i>'
        : 'Voir plus de jeux <i data-lucide="chevron-down"></i>';
    }
    try {
      lucide.createIcons();
    } catch (e) {}
  }

  static toggleMoreGames() {
    this.showAllGames = !this.showAllGames;
    this.render(this.games);
  }
}

export class DetailView {
  static render(game) {
    if (!game) return;
    const titleEl = document.getElementById("detail-game-title");
    const descEl = document.getElementById("detail-game-desc");
    const coverEl = document.getElementById("detail-game-cover");
    if (titleEl) titleEl.textContent = game.name;
    if (descEl) descEl.textContent = game.description;
    if (coverEl && game.coverImage) {
      coverEl.style.backgroundImage = `url("${game.coverImage}")`;
    }

    const grid = document.getElementById("products-grid");
    if (!grid) return;
    grid.innerHTML = game.products
      .map(
        (product) => `
            <div class="product-card relative bg-white dark:bg-neutral-800 rounded-2xl border border-instagram-border dark:border-neutral-800 p-4 flex flex-col items-center gap-2 hover:border-instagram-blue dark:hover:border-instagram-blue hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-white/5 transition-all duration-300 group animate-scale-in">
                ${product.badge ? `<span class="absolute -top-2 right-2 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${product.badge === "CHEAPEST" ? "bg-instagram-green text-white" : product.badge === "POPULAIRE" ? "bg-instagram-blue text-white" : product.badge === "HOT" ? "bg-instagram-yellow text-white" : "bg-instagram-rose text-white"}">${product.badge}</span>` : ""}
                <div class="w-16 h-16 rounded-full bg-gradient-to-br from-instagram-bgSecondary to-white dark:from-neutral-900 dark:to-neutral-950 flex items-center justify-center">
                    <i data-lucide="gem" class="w-8 h-8 text-instagram-blue"></i>
                </div>
                <div class="text-center w-full">
                    <p class="text-sm font-extrabold mb-0.5">${product.amount}</p>
                    <p class="text-lg font-black text-instagram-blue">${product.price.toLocaleString("fr-FR")} <span class="text-xs text-instagram-textSecondary dark:text-neutral-400 font-semibold">Ar</span></p>
                </div>
                <button class="add-to-cart-btn w-full py-2 rounded-xl border bg-neutral-300 dark:bg-neutral-600 hover:bg-neutral-600 text-white text-xs font-bold uppercase tracking-wider transition-colors" data-product-id="${product.id}">AJOUTER</button>
            </div>
        `,
      )
      .join("");
    try {
      lucide.createIcons();
    } catch (e) {}
  }
}

export class ProfilView {
  static render() {
    const walletGrid = document.getElementById("wallet-games-grid");
    if (walletGrid) {
      if (!AuthModel.currentUser) {
        walletGrid.innerHTML = `<div class="col-span-full text-center py-6 text-instagram-textSecondary dark:text-neutral-400 text-sm">Aucune information</div>`;
      } else {
        walletGrid.innerHTML = GameModel.games
          .map(
            (game) => `
                  <button class="wallet-game-card flex items-center gap-3 p-3 rounded-xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-instagram-blue hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-all text-left" data-game-id="${game.id}" data-action="uid">
                      <img src="${game.image}" alt="${game.name}" class="w-10 h-10 object-contain" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(game.name)}&background=833AB4&color=fff&size=80'"/>
                      <span class="text-xs font-bold truncate">${game.name}</span>
                  </button>
              `,
          )
          .join("");
      }
    }

    const uidsList = document.getElementById("uids-list");
    if (uidsList) {
      if (!AuthModel.currentUser) {
        uidsList.innerHTML = `<div class="px-4 py-6 text-center text-sm text-instagram-textSecondary dark:text-neutral-400">Aucune information</div>`;
      } else {
        uidsList.innerHTML = GameModel.games
          .map((game) => {
            const uid = UserModel.getGameId(game.id);
            return `
              <div class="flex items-center justify-between px-4 py-3">
                <div class="flex items-center gap-3">
                  <img src="${game.image}" alt="${game.name}" class="w-9 h-9 object-contain" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(game.name)}&background=833AB4&color=fff&size=80'"/>
                  <div>
                    <p class="text-sm font-bold">${game.name}</p>
                    <p class="text-xs text-instagram-textSecondary dark:text-neutral-400">${game.currency}</p>
                  </div>
                </div>
                <button class="px-3 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-xs font-semibold hover:border-instagram-blue hover:text-instagram-blue transition-colors" data-action="uid" data-game-id="${game.id}">
                  ${uid ? `<span class="font-mono text-instagram-blue">${escapeHtml(uid)}</span>` : "Renseigner UID"}
                </button>
              </div>
            `;
          })
          .join("");
      }
    }

    const nameEl = document.querySelector("#page-profil h3");
    if (nameEl)
      nameEl.textContent = AuthModel.currentUser
        ? UserModel.name || AuthModel.currentUser.name
        : "Invité";
    const profileDia = document.getElementById("profile-diamonds");
    if (profileDia)
      profileDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    try {
      lucide.createIcons();
    } catch (e) {}
  }
}

export class HistoriqueView {
  static esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  static txStatus(status) {
    if (status === "valide")
      return {
        key: "completed",
        className: "bg-green-50 dark:bg-green-950/30 text-instagram-green",
        text: "Terminé",
      };
    if (status === "rejete")
      return {
        key: "cancelled",
        className: "bg-red-50 dark:bg-red-950/30 text-instagram-red",
        text: "Rejeté",
      };
    return {
      key: "pending",
      className: "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow",
      text: "En validation",
    };
  }

  static transactionCard(tx) {
    const account = AccountStoreModel.find(tx.account_id);
    const gameType = account?.game_type || "Compte";
    const cover = account?.images_proof?.[0] || gameCoverFor(gameType);
    const status = this.txStatus(tx.status);
    const revealId = "tx-secret-" + tx.id;
    const credentials =
      tx.status === "valide" && account
        ? `
          <button class="tx-reveal-btn w-full py-2 rounded-lg bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white text-xs font-extrabold flex items-center justify-center gap-2" data-target="${revealId}">
            <i data-lucide="key-round" class="w-3.5 h-3.5"></i>
            Afficher mes accès secrets
          </button>
          <div id="${revealId}" class="hidden mt-2 rounded-xl border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3 space-y-2">
            <p class="text-[10px] font-extrabold uppercase tracking-wider text-green-700 dark:text-green-400 flex items-center gap-1"><i data-lucide="shield-check" class="w-3 h-3"></i> Accès validés par MickaStore</p>
            ${this.secretRow("Méthode", account.login_method)}
            ${this.secretRow("Email principal", account.account_email)}
            ${this.secretRow("Mot de passe", account.account_password, true)}
            ${account.recovery_email ? this.secretRow("Email de récupération", account.recovery_email) : ""}
            ${account.backup_email ? this.secretRow("Email de secours", account.backup_email) : ""}
            <button class="tx-copy-all-btn w-full py-1.5 rounded-lg border border-green-300 dark:border-green-900 text-[10px] font-bold text-green-700 dark:text-green-400" data-account-id="${account.id}">Copier tous les accès</button>
          </div>`
        : "";
    return `
      <div class="bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden animate-slide-up">
        <div class="flex items-center justify-between p-3 border-b border-instagram-border dark:border-neutral-800">
          <div class="flex items-center gap-3 min-w-0">
            <img src="${escapeHtml(cover)}" alt="" class="w-10 h-10 object-cover rounded-lg bg-instagram-bgSecondary dark:bg-neutral-900 shrink-0"/>
            <div class="min-w-0">
              <p class="text-sm font-bold truncate">${this.esc(tx.account_title || "Compte de jeu")}</p>
              <p class="text-xs text-instagram-textSecondary dark:text-neutral-400">${this.esc(gameType)} · Compte</p>
            </div>
          </div>
          <span class="px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${status.className}">${status.text}</span>
        </div>
        <div class="p-3 space-y-1.5 text-sm">
          <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Montant</span><span class="font-extrabold text-instagram-blue">${formatAr(tx.price_ar)}</span></div>
          <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Opérateur</span><span class="font-semibold">${this.esc(tx.payment_operator)}</span></div>
          <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Référence SMS</span><span class="font-mono text-xs font-semibold">${this.esc(tx.sms_reference)}</span></div>
          <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">N° Transaction</span><span class="font-mono text-[10px] text-instagram-textSecondary dark:text-neutral-400">${this.esc(tx.id)}</span></div>
          <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Date</span><span class="text-xs text-instagram-textSecondary dark:text-neutral-400">${formatDate(tx.created_at)}</span></div>
          ${tx.status === "en_attente" ? `<p class="mt-2 px-3 py-2 rounded-lg bg-yellow-50 dark:bg-yellow-950/30 text-[11px] font-semibold text-instagram-yellow flex items-center gap-2"><i data-lucide="clock" class="w-3.5 h-3.5"></i> Vérification manuelle du paiement en cours par l'administrateur.</p>` : ""}
          ${tx.status === "rejete" ? `<p class="mt-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/30 text-[11px] font-semibold text-instagram-red">Paiement rejeté${tx.rejection_reason ? " : " + this.esc(tx.rejection_reason) : ""}. Contactez le support.</p>` : ""}
          ${tx.status === "valide" ? `<p class="mt-2 px-3 py-2 rounded-lg bg-green-50 dark:bg-green-950/30 text-[11px] font-semibold text-green-700 dark:text-green-400 flex items-center gap-2"><i data-lucide="badge-check" class="w-3.5 h-3.5"></i> Paiement validé — vos accès sont disponibles ci-dessous.</p>` : ""}
          ${credentials}
        </div>
      </div>`;
  }

  static secretRow(label, value, mono = false) {
    const safe = this.esc(value || "-");
    return `
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">${label}</span>
        <button class="tx-copy-btn text-[11px] font-bold ${mono ? "font-mono" : ""} text-right truncate max-w-[60%] hover:text-instagram-blue" data-copy="${encodeURIComponent(value || "")}" title="Copier">${safe}</button>
      </div>`;
  }

  static render(filter = "all") {
    const list = document.getElementById("history-list");
    if (!list) return;
    const user = AuthModel.currentUser;
    const transactions = user ? TransactionStoreModel.forBuyer(user.id) : [];
    const entries = [
      ...OrderStoreModel.orders.map((order) => ({
        kind: "order",
        data: order,
        status: order.status,
        created: order.created_at
          ? Date.parse(order.created_at) || 0
          : order.id?.includes("-")
            ? parseInt(order.id.split("-")[1]) || 0
            : 0,
      })),
      ...transactions.map((tx) => ({
        kind: "tx",
        data: tx,
        status: this.txStatus(tx.status).key,
        created: tx.created_at || 0,
      })),
    ]
      .filter((entry) => filter === "all" || entry.status === filter)
      .sort((a, b) => b.created - a.created);

    if (entries.length === 0) {
      list.innerHTML = `<div class="text-center py-10 text-instagram-textSecondary dark:text-neutral-400"><i data-lucide="inbox" class="w-12 h-12 mx-auto mb-2 opacity-50"></i><p class="text-sm">Aucune commande</p></div>`;
      try {
        lucide.createIcons();
      } catch (e) {}
      HeaderView.updateHistoryBadge();
      return;
    }

    list.innerHTML = entries
      .map((entry) => {
        if (entry.kind === "tx") return this.transactionCard(entry.data);
        const order = entry.data;
        const game = GameModel.games.find((g) => g.id === order.gameId);
        const statusClass =
          order.status === "completed"
            ? "bg-green-50 dark:bg-green-950/30 text-instagram-green"
            : order.status === "cancelled"
              ? "bg-red-50 dark:bg-red-950/30 text-instagram-red"
              : "bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow";
        const statusText =
          order.status === "completed"
            ? "Terminé"
            : order.status === "cancelled"
              ? "Annulé"
              : "En attente";
        const dateStr = order.created_at
          ? new Date(order.created_at).toLocaleString("fr-FR")
          : order.id && order.id.includes("-")
            ? new Date(parseInt(order.id.split("-")[1])).toLocaleString("fr-FR")
            : "";
        return `
          <div class="bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden animate-slide-up">
            <div class="flex items-center justify-between p-3 border-b border-instagram-border dark:border-neutral-800">
              <div class="flex items-center gap-3">
                <img src="${escapeHtml(game?.image || "./images/games/freefire.png")}" alt="" class="w-10 h-10 object-contain rounded-lg bg-instagram-bgSecondary dark:bg-neutral-900"/>
                <div>
                  <p class="text-sm font-bold">${escapeHtml(game?.name || order.gameId)}</p>
                  <p class="text-xs text-instagram-textSecondary dark:text-neutral-400">${escapeHtml(order.productName)} x${order.quantity}</p>
                </div>
              </div>
              <span class="px-2 py-1 rounded-lg text-[10px] font-bold ${statusClass}">
                ${statusText}
              </span>
            </div>
            <div class="p-3 space-y-1.5 text-sm">
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">UID</span><span class="font-mono font-semibold text-instagram-blue">${escapeHtml(order.uid)}</span></div>
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Total</span><span class="font-extrabold">${order.total.toLocaleString("fr-FR")} Ar</span></div>
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">N° Commande</span><span class="font-mono text-xs text-instagram-textSecondary dark:text-neutral-400">${escapeHtml(order.id)}</span></div>
              ${dateStr ? `<div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Date</span><span class="text-xs text-instagram-textSecondary dark:text-neutral-400">${escapeHtml(dateStr)}</span></div>` : ""}
              <div class="flex gap-2 pt-2">
                <button class="copy-order-btn flex-1 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-xs font-semibold hover:border-instagram-blue hover:text-instagram-blue transition-colors" data-text="${escapeHtml(order.id)}|${escapeHtml(order.uid)}|${escapeHtml(order.gameId)}|${escapeHtml(order.productName)}|${order.quantity}|${order.total}">Copier commande</button>
                <button class="copy-uid-btn flex-1 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-xs font-semibold hover:border-instagram-green hover:text-instagram-green transition-colors" data-text="${escapeHtml(order.uid)}">Copier UID</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
    try {
      lucide.createIcons();
    } catch (e) {}
    HeaderView.updateHistoryBadge();
  }
}

export class CartView {
  static credentialsTemplate(gameId) {
    const game = GameModel.games.find((g) => g.id === gameId);
    const item = CartModel.items.find((i) => i.gameId === gameId);
    const uid = String(item?.uid || "");
    const safeUid = uid.replace(/"/g, "&quot;");
    const nickname = String(
      item?.nickname ||
        (uid === UserModel.getGameId(gameId)
          ? UserModel.getGameNickname(gameId)
          : "") ||
        "",
    );
    const safeNickname = nickname
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const verified = uid !== "" && nickname !== "";
    return `
      <div class="bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden" data-credentials-game="${gameId}">
        <div class="flex items-center gap-2 px-4 py-3 border-b border-instagram-border dark:border-neutral-800">
          <div class="w-6 h-6 rounded-full bg-instagram-green flex items-center justify-center shrink-0">
            <i data-lucide="check" class="w-4 h-4 text-white"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-sm font-extrabold text-instagram-text dark:text-neutral-100">Identifiants du Jeu</h2>
            <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 truncate">${game?.name || gameId}</p>
          </div>
        </div>
        <div class="p-4 space-y-3">
          <div>
            <label for="player-id-${gameId}" class="block text-xs font-semibold text-instagram-textSecondary dark:text-neutral-400 mb-1">Player ID</label>
            <div class="flex gap-2">
              <input id="player-id-${gameId}" type="text" inputmode="numeric" pattern="[0-9]*" value="${safeUid}" class="player-id-input flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white dark:bg-neutral-950 border ${verified ? "border-instagram-green dark:border-instagram-green" : "border-instagram-border dark:border-neutral-700"} focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none transition-all text-sm" autocomplete="off">
              <button type="button" class="verify-player-btn inline-flex items-center justify-center gap-1.5 min-w-[96px] shrink-0 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all">Vérifier</button>
            </div>
            <p class="player-id-error text-[10px] text-instagram-red mt-1 hidden">Player ID invalide (8 chiffres minimum).</p>
          </div>
          <div class="player-verified ${verified ? "flex" : "hidden"} items-center gap-2 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900">
            <i data-lucide="check-circle" class="w-4 h-4 text-instagram-green"></i>
            <span class="text-xs font-bold text-green-700 dark:text-green-400 uppercase tracking-wide">${safeNickname}</span>
          </div>
        </div>
      </div>
    `;
  }

  static focusCredentials(gameId) {
    const section = document.querySelector(
      `[data-credentials-game="${gameId}"]`,
    );
    if (!section) return;
    section.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = section.querySelector(".player-id-input");
    setTimeout(() => input?.focus(), 350);
  }

  static render() {
    const container = document.getElementById("cart-items");
    const totalEl = document.getElementById("cart-total");
    const countEl = document.getElementById("cart-count");
    if (!container) return;
    if (CartModel.items.length === 0) {
      container.innerHTML = `<div class="text-center py-10 text-instagram-textSecondary dark:text-neutral-400"><i data-lucide="shopping-cart" class="w-12 h-12 mx-auto mb-2 opacity-50"></i><p class="text-sm">Panier vide</p></div>`;
      if (totalEl) totalEl.textContent = "0 Ar";
      if (countEl) countEl.textContent = "0 article(s)";
      try {
        lucide.createIcons();
      } catch (e) {}
      HeaderView.updateCartBadge();
      return;
    }
    const topupItems = CartModel.items.filter(
      (item) => item.kind !== "account",
    );
    const gameIds = [...new Set(topupItems.map((item) => item.gameId))];
    const credentials = gameIds
      .map((gameId) => this.credentialsTemplate(gameId))
      .join("");
    const items = CartModel.items
      .map((item) => {
        if (item.kind === "account") {
          const account = AccountStoreModel.find(item.accountId);
          const until = account?.reserved_until || item.reservedUntil || 0;
          const accountImage =
            account?.images_proof?.[0] || gameCoverFor(item.gameType);
          return `
            <div class="p-3 rounded-xl bg-white dark:bg-neutral-950 border border-yellow-200 dark:border-yellow-900">
              <div class="flex items-start gap-3">
                <img src="${escapeHtml(accountImage)}" alt="" class="w-12 h-12 object-cover rounded-lg shrink-0"/>
                <div class="min-w-0 flex-1">
                  <p class="text-[9px] font-extrabold uppercase tracking-wider text-instagram-rose">Compte ${escapeHtml(item.gameType)}</p>
                  <p class="text-xs font-bold leading-snug line-clamp-2">${escapeHtml(item.productName)}</p>
                  <div class="flex items-center gap-1.5 mt-1 text-[10px] font-bold text-instagram-yellow">
                    <i data-lucide="timer" class="w-3 h-3"></i>
                    <span class="js-cart-countdown" data-until="${until}">${AccountsView.countdownText(until)}</span>
                    <span class="font-normal text-instagram-textSecondary dark:text-neutral-400">restantes</span>
                  </div>
                </div>
                <div class="flex flex-col items-end gap-1">
                  <span class="text-sm font-extrabold">${formatAr(item.price * item.quantity)}</span>
                  <button class="cart-remove-btn w-7 h-7 rounded-full bg-white dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 flex items-center justify-center hover:bg-red-50 hover:border-instagram-red hover:text-instagram-red transition-colors" data-product-id="${item.productId}">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            </div>
          `;
        }
        const game = GameModel.games.find((g) => g.id === item.gameId);
        return `
          <div class="flex items-center justify-between p-3 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800">
            <div class="flex items-center gap-3 flex-1 min-w-0">
              <img src="${game?.image || "./images/games/freefire.png"}" alt="" class="w-10 h-10 object-contain rounded-lg"/>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold truncate">${escapeHtml(game?.name || item.gameId)} - ${escapeHtml(item.productName)}</p>
                <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 font-mono">UID: ${escapeHtml(item.uid || "-")}</p>
                <div class="flex items-center gap-2 mt-1">
                  <button class="cart-qty-btn w-5 h-5 rounded-full bg-white dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 flex items-center justify-center" data-action="dec" data-product-id="${item.productId}"><i data-lucide="minus" class="w-3 h-3"></i></button>
                  <span class="text-[10px] text-instagram-blue font-semibold">x${item.quantity}</span>
                  <button class="cart-qty-btn w-5 h-5 rounded-full bg-white dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 flex items-center justify-center" data-action="inc" data-product-id="${item.productId}"><i data-lucide="plus" class="w-3 h-3"></i></button>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-extrabold">${(item.price * item.quantity).toLocaleString("fr-FR")} Ar</span>
              <button class="cart-remove-btn w-7 h-7 rounded-full bg-white dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 flex items-center justify-center hover:bg-red-50 hover:border-instagram-red hover:text-instagram-red transition-colors" data-product-id="${item.productId}">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        `;
      })
      .join("");
    container.innerHTML = `${credentials}${items}`;
    if (totalEl)
      totalEl.textContent = CartModel.total.toLocaleString("fr-FR") + " Ar";
    if (countEl) countEl.textContent = CartModel.count + " article(s)";
    try {
      lucide.createIcons();
    } catch (e) {}
    HeaderView.updateCartBadge();
  }
}

export class AIView {
  static escape(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  static format(text) {
    return this.escape(text).replace(/\n/g, "<br>");
  }

  static addMessage(text, isUser = false) {
    const container = document.getElementById("ai-messages");
    if (!container) return;
    if (isUser) {
      const msg = document.createElement("div");
      msg.className = "flex gap-2 justify-end animate-slide-up";
      msg.innerHTML = `
        <div class="bg-gradient-to-r from-instagram-blue to-cyan-500 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%]">
          <p class="text-sm">${this.format(text)}</p>
        </div>
      `;
      container.appendChild(msg);
    } else {
      const msg = document.createElement("div");
      msg.className = "flex gap-2 animate-slide-up";
      msg.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center shrink-0">
          <i data-lucide="bot" class="w-4 h-4 text-white"></i>
        </div>
        <div class="bg-instagram-bgSecondary dark:bg-neutral-900 rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
          <p class="text-sm">${this.format(text)}</p>
        </div>
      `;
      container.appendChild(msg);
    }
    container.scrollTop = container.scrollHeight;
    try {
      lucide.createIcons();
    } catch (e) {}
  }

  static showTyping() {
    const container = document.getElementById("ai-messages");
    if (!container || document.getElementById("ai-typing")) return;
    const msg = document.createElement("div");
    msg.id = "ai-typing";
    msg.className = "flex gap-2 animate-slide-up";
    msg.innerHTML = `
      <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center shrink-0">
        <i data-lucide="bot" class="w-4 h-4 text-white"></i>
      </div>
      <div class="bg-instagram-bgSecondary dark:bg-neutral-900 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[80%] flex items-center gap-1">
        <span class="w-1.5 h-1.5 rounded-full bg-instagram-textSecondary dark:bg-neutral-400 animate-bounce"></span>
        <span class="w-1.5 h-1.5 rounded-full bg-instagram-textSecondary dark:bg-neutral-400 animate-bounce" style="animation-delay:-0.15s"></span>
        <span class="w-1.5 h-1.5 rounded-full bg-instagram-textSecondary dark:bg-neutral-400 animate-bounce" style="animation-delay:-0.3s"></span>
      </div>
    `;
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
    try {
      lucide.createIcons();
    } catch (e) {}
  }

  static hideTyping() {
    document.getElementById("ai-typing")?.remove();
  }
}

export class ToastView {
  static show(message, duration = 2500, variant = "default") {
    const toast = document.getElementById("toast");
    const msg = document.getElementById("toast-message");
    if (!toast || !msg) return;
    msg.textContent = message;
    toast.classList.toggle("toast-lux", variant === "lux");
    toast.classList.remove("opacity-0", "pointer-events-none");
    toast.classList.add("opacity-100");
    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      toast.classList.add("opacity-0", "pointer-events-none");
      toast.classList.remove("opacity-100");
    }, duration);
  }

  static showLux(message, duration = 3500) {
    this.show(message, duration, "lux");
  }
}

console.log("Views loaded");

globalThis.HeaderView = HeaderView;
globalThis.HomeView = HomeView;
globalThis.DetailView = DetailView;
globalThis.ProfilView = ProfilView;
globalThis.HistoriqueView = HistoriqueView;
globalThis.CartView = CartView;
globalThis.AIView = AIView;
globalThis.ToastView = ToastView;
