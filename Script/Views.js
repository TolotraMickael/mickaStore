// @ts-nocheck

class HeaderView {
  static render() {
    const balAr = document.getElementById("balance-ar");
    const balDia = document.getElementById("balance-diamonds");
    const profileDia = document.getElementById("profile-diamonds");
    if (balAr) balAr.textContent = AuthModel.currentUser ? UserModel.balanceAr.toLocaleString("fr-FR") : "0";
    if (balDia) balDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    if (profileDia) profileDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    this.updateCartBadge();
    this.updateHistoryBadge();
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
    const pending = OrderStoreModel.orders.filter((o) => o.status === "pending").length;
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

class HomeView {
  static render(games) {
    const grid = document.getElementById("games-grid");
    if (!grid) return;
    if (games.length === 0) {
      grid.innerHTML = `<div class="col-span-full text-center py-10 text-instagram-textSecondary dark:text-neutral-400"><p class="text-sm">Aucun jeu trouvé</p></div>`;
      try { lucide.createIcons(); } catch (e) {}
      return;
    }
    grid.innerHTML = games
      .map(
        (game) => `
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
                </div>
            </div>
        `
      )
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }
}

class DetailView {
  static render(game) {
    if (!game) return;
    const titleEl = document.getElementById("detail-game-title");
    const descEl = document.getElementById("detail-game-desc");
    if (titleEl) titleEl.textContent = game.name;
    if (descEl) descEl.textContent = game.description;

    const grid = document.getElementById("products-grid");
    if (!grid) return;
    grid.innerHTML = game.products
      .map(
        (product) => `
            <div class="product-card relative bg-white dark:bg-neutral-800 rounded-2xl border border-instagram-border dark:border-neutral-800 p-4 flex flex-col items-center gap-2 hover:border-instagram-blue dark:hover:border-instagram-blue hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-white/5 transition-all duration-300 group animate-scale-in">
                ${product.badge ? `<span class="absolute -top-2 right-2 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${product.badge === 'CHEAPEST' ? 'bg-instagram-green text-white' : product.badge === 'POPULAIRE' ? 'bg-instagram-blue text-white' : product.badge === 'HOT' ? 'bg-instagram-yellow text-white' : 'bg-instagram-rose text-white'}">${product.badge}</span>` : ''}
                <div class="w-16 h-16 rounded-full bg-gradient-to-br from-instagram-bgSecondary to-white dark:from-neutral-900 dark:to-neutral-950 flex items-center justify-center">
                    <i data-lucide="gem" class="w-8 h-8 text-instagram-blue"></i>
                </div>
                <div class="text-center w-full">
                    <p class="text-sm font-extrabold mb-0.5">${product.amount}</p>
                    <p class="text-lg font-black text-instagram-blue">${product.price.toLocaleString("fr-FR")} <span class="text-xs text-instagram-textSecondary dark:text-neutral-400 font-semibold">Ar</span></p>
                </div>
                <button class="add-to-cart-btn w-full py-2 rounded-xl border bg-neutral-300 dark:bg-neutral-600 hover:bg-neutral-600 text-white text-xs font-bold uppercase tracking-wider transition-colors" data-product-id="${product.id}">AJOUTER</button>
            </div>
        `
      )
      .join("");
    try { lucide.createIcons(); } catch (e) {}
  }
}

class ProfilView {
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
              `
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
                  ${uid ? `<span class="font-mono text-instagram-blue">${uid}</span>` : "Renseigner UID"}
                </button>
              </div>
            `;
          })
          .join("");
      }
    }

    const nameEl = document.querySelector("#page-profil h3");
    if (nameEl) nameEl.textContent = AuthModel.currentUser ? (UserModel.name || AuthModel.currentUser.name) : "Invité";
    const profileDia = document.getElementById("profile-diamonds");
    if (profileDia) profileDia.textContent = AuthModel.currentUser ? UserModel.diamonds : 0;
    try {
      lucide.createIcons();
    } catch (e) {}
  }
}

class HistoriqueView {
  static render(filter = "all") {
    const list = document.getElementById("history-list");
    if (!list) return;
    let orders = [...OrderStoreModel.orders];
    if (filter !== "all") {
      orders = orders.filter((o) => o.status === filter);
    }
    if (orders.length === 0) {
      list.innerHTML = `<div class="text-center py-10 text-instagram-textSecondary dark:text-neutral-400"><i data-lucide="inbox" class="w-12 h-12 mx-auto mb-2 opacity-50"></i><p class="text-sm">Aucune commande</p></div>`;
      try { lucide.createIcons(); } catch (e) {}
      HeaderView.updateHistoryBadge();
      return;
    }
    list.innerHTML = orders
      .map((order) => {
        const game = GameModel.games.find((g) => g.id === order.gameId);
        const statusClass = order.status === 'completed' ? 'bg-green-50 dark:bg-green-950/30 text-instagram-green' : order.status === 'cancelled' ? 'bg-red-50 dark:bg-red-950/30 text-instagram-red' : 'bg-yellow-50 dark:bg-yellow-950/30 text-instagram-yellow';
        const statusText = order.status === 'completed' ? 'Terminé' : order.status === 'cancelled' ? 'Annulé' : 'En attente';
        const dateStr = order.id && order.id.includes("-") ? new Date(parseInt(order.id.split("-")[1])).toLocaleString("fr-FR") : "";
        return `
          <div class="bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden animate-slide-up">
            <div class="flex items-center justify-between p-3 border-b border-instagram-border dark:border-neutral-800">
              <div class="flex items-center gap-3">
                <img src="${game?.image || './images/games/freefire.svg'}" alt="" class="w-10 h-10 object-contain rounded-lg bg-instagram-bgSecondary dark:bg-neutral-900"/>
                <div>
                  <p class="text-sm font-bold">${game?.name || order.gameId}</p>
                  <p class="text-xs text-instagram-textSecondary dark:text-neutral-400">${order.productName} x${order.quantity}</p>
                </div>
              </div>
              <span class="px-2 py-1 rounded-lg text-[10px] font-bold ${statusClass}">
                ${statusText}
              </span>
            </div>
            <div class="p-3 space-y-1.5 text-sm">
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">UID</span><span class="font-mono font-semibold text-instagram-blue">${order.uid}</span></div>
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Total</span><span class="font-extrabold">${order.total.toLocaleString('fr-FR')} Ar</span></div>
              <div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">N° Commande</span><span class="font-mono text-xs text-instagram-textSecondary dark:text-neutral-400">${order.id}</span></div>
              ${dateStr ? `<div class="flex justify-between"><span class="text-instagram-textSecondary dark:text-neutral-400">Date</span><span class="text-xs text-instagram-textSecondary dark:text-neutral-400">${dateStr}</span></div>` : ""}
              <div class="flex gap-2 pt-2">
                <button class="copy-order-btn flex-1 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-xs font-semibold hover:border-instagram-blue hover:text-instagram-blue transition-colors" data-text="${order.id}|${order.uid}|${order.gameId}|${order.productName}|${order.quantity}|${order.total}">Copier commande</button>
                <button class="copy-uid-btn flex-1 py-1.5 rounded-lg border border-instagram-border dark:border-neutral-800 text-xs font-semibold hover:border-instagram-green hover:text-instagram-green transition-colors" data-text="${order.uid}">Copier UID</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
    try { lucide.createIcons(); } catch (e) {}
    HeaderView.updateHistoryBadge();
  }
}

class CartView {
  static credentialsTemplate(gameId) {
    const game = GameModel.games.find((g) => g.id === gameId);
    const item = CartModel.items.find((i) => i.gameId === gameId);
    const uid = String(item?.uid || "");
    const safeUid = uid.replace(/"/g, "&quot;");
    const nickname = String(item?.nickname || (uid === UserModel.getGameId(gameId) ? UserModel.getGameNickname(gameId) : "") || "");
    const safeNickname = nickname.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const verified = uid !== "" && nickname !== "";
    return `
      <div class="bg-white dark:bg-neutral-950 rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden" data-credentials-game="${gameId}">
        <div class="flex items-center gap-2 px-4 py-3 border-b border-instagram-border dark:border-neutral-800">
          <div class="w-6 h-6 rounded-full bg-instagram-green flex items-center justify-center flex-shrink-0">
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
              <button type="button" class="verify-player-btn inline-flex items-center justify-center gap-1.5 min-w-[96px] flex-shrink-0 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all">Vérifier</button>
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
    const section = document.querySelector(`[data-credentials-game="${gameId}"]`);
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
      try { lucide.createIcons(); } catch (e) {}
      HeaderView.updateCartBadge();
      return;
    }
    const gameIds = [...new Set(CartModel.items.map((item) => item.gameId))];
    const credentials = gameIds.map((gameId) => this.credentialsTemplate(gameId)).join("");
    const items = CartModel.items
      .map((item) => {
        const game = GameModel.games.find((g) => g.id === item.gameId);
        return `
          <div class="flex items-center justify-between p-3 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800">
            <div class="flex items-center gap-3 flex-1 min-w-0">
              <img src="${game?.image || './images/games/freefire.svg'}" alt="" class="w-10 h-10 object-contain rounded-lg"/>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold truncate">${game?.name || item.gameId} - ${item.productName}</p>
                <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 font-mono">UID: ${item.uid || "-"}</p>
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
    if (totalEl) totalEl.textContent = CartModel.total.toLocaleString("fr-FR") + " Ar";
    if (countEl) countEl.textContent = CartModel.count + " article(s)";
    try { lucide.createIcons(); } catch (e) {}
    HeaderView.updateCartBadge();
  }
}

class AIView {
  static addMessage(text, isUser = false) {
    const container = document.getElementById("ai-messages");
    if (!container) return;
    if (isUser) {
      const msg = document.createElement("div");
      msg.className = "flex gap-2 justify-end animate-slide-up";
      msg.innerHTML = `
        <div class="bg-gradient-to-r from-instagram-blue to-cyan-500 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%]">
          <p class="text-sm">${text.replace(/\n/g, '<br>')}</p>
        </div>
      `;
      container.appendChild(msg);
    } else {
      const msg = document.createElement("div");
      msg.className = "flex gap-2 animate-slide-up";
      msg.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center flex-shrink-0">
          <i data-lucide="bot" class="w-4 h-4 text-white"></i>
        </div>
        <div class="bg-instagram-bgSecondary dark:bg-neutral-900 rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
          <p class="text-sm">${text.replace(/\n/g, '<br>')}</p>
        </div>
      `;
      container.appendChild(msg);
    }
    container.scrollTop = container.scrollHeight;
    lucide.createIcons();
  }
}

class ToastView {
  static show(message, duration = 2500) {
    const toast = document.getElementById("toast");
    const msg = document.getElementById("toast-message");
    if (!toast || !msg) return;
    msg.textContent = message;
    toast.classList.remove("opacity-0", "pointer-events-none");
    toast.classList.add("opacity-100");
    setTimeout(() => {
      toast.classList.add("opacity-0", "pointer-events-none");
      toast.classList.remove("opacity-100");
    }, duration);
  }
}

console.log("Views loaded");
