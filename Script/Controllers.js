// @ts-nocheck

class ModalAnimation {
  static open(modal) {
    if (!modal) return;
    modal.classList.remove("hidden");
    const panel = modal.querySelector(".animate-modal-in");
    const overlay = modal.querySelector(".animate-modal-overlay");
    [panel, overlay].forEach((el) => {
      if (!el) return;
      const cls = el === panel ? "animate-modal-in" : "animate-modal-overlay";
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    });
  }
}

class NavigationController {
  static navigate(pageId) {
    if (pageId === 'profil' && !AuthModel.currentUser) {
      ModalAnimation.open(document.getElementById("auth-gate"));
      document.body.style.overflow = "hidden";
      return;
    }
    document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
    const target = document.getElementById("page-" + pageId);
    if (target) {
      target.classList.add("active");
      target.classList.remove("animate-fade-in");
      void target.offsetWidth;
      target.classList.add("animate-fade-in");
    }

    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.remove("active");
      item.classList.remove("text-instagram-rose");
      item.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
      if (item.dataset.page === pageId) {
        item.classList.add("active");
        item.classList.add("text-instagram-rose");
        item.classList.remove("text-instagram-textSecondary", "dark:text-neutral-400");
      }
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    this.renderPage(pageId);
  }

  static renderPage(pageId) {
    switch (pageId) {
      case "home":
        HomeView.render(GameModel.getFilteredGames(""));
        break;
      case "historique":
        HistoriqueView.render("all");
        break;
      case "profil":
        ProfilView.render();
        HeaderView.render();
        break;
    }
  }

  static showDetail(gameId) {
    GameModel.setGame(gameId);
    document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
    const target = document.getElementById("page-detail");
    if (target) {
      target.classList.add("active");
      target.classList.remove("animate-fade-in");
      void target.offsetWidth;
      target.classList.add("animate-fade-in");
    }
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.remove("active", "text-instagram-blue");
      item.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (GameModel.currentGame) DetailView.render(GameModel.currentGame);
    lucide.createIcons();
  }

  static goBack() {
    NavigationController.navigate("home");
  }
}

class HomeController {
  static init() {
    const grid = document.getElementById("games-grid");
    if (grid) {
      grid.addEventListener("click", (e) => {
        const card = e.target.closest(".game-card");
        if (card) {
          NavigationController.showDetail(card.dataset.gameId);
        }
      });
    }

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const query = e.target.value;
        HomeView.render(GameModel.getFilteredGames(query, "all"));
      });
    }
  }
}

class DetailController {
  static init() {
    const btnBack = document.getElementById("btn-back");
    if (btnBack) {
      btnBack.addEventListener("click", () => NavigationController.goBack());
    }

    const serviceTabs = document.getElementById("service-tabs");
    if (serviceTabs) {
      serviceTabs.addEventListener("click", (e) => {
        const tab = e.target.closest(".service-tab");
        if (tab) {
          document.querySelectorAll(".service-tab").forEach((t) => {
            t.classList.remove("active", "bg-instagram-blue", "text-white", "border-instagram-blue");
            t.classList.add("bg-white", "dark:bg-neutral-950", "border-instagram-border", "dark:border-neutral-800");
          });
          tab.classList.add("active", "bg-instagram-blue", "text-white", "border-instagram-blue");
          tab.classList.remove("bg-white", "dark:bg-neutral-950", "border-instagram-border", "dark:border-neutral-800");
          GameModel.setService(tab.dataset.service);
          if (GameModel.currentGame) DetailView.render(GameModel.currentGame);
        }
      });
    }

    const productsGrid = document.getElementById("products-grid");
    if (productsGrid) {
      productsGrid.addEventListener("click", (e) => {
        const btn = e.target.closest(".add-to-cart-btn");
        if (btn) {
          const productId = btn.dataset.productId;
          const product = GameModel.currentGame?.products.find((p) => p.id === productId);
          if (product) {
            const uid = UserModel.getGameId(product.gameId);
            const nickname = UserModel.getGameNickname(product.gameId);
            CartModel.addItem(product, uid || "", nickname);
            CartController.open();
            ToastView.show(uid ? `${product.amount} ajouté au panier` : "Article ajouté - vérifiez votre Player ID");
            if (!uid) {
              setTimeout(() => CartView.focusCredentials(product.gameId), 380);
            }
          }
        }
      });
    }
  }
}

class UIDModal {
  static currentGameId = null;
  static init() {
    const modal = document.getElementById("uid-modal");
    const overlay = document.getElementById("uid-modal-overlay");
    const closeBtn = document.getElementById("btn-close-uid");
    const saveBtn = document.getElementById("btn-save-uid");
    const input = document.getElementById("uid-input");

    const close = () => {
      modal?.classList.add("hidden");
    };

    overlay?.addEventListener("click", close);
    closeBtn?.addEventListener("click", close);

    saveBtn?.addEventListener("click", () => {
      if (!this.currentGameId) return;
      const uid = input?.value || "";
      UserModel.setGameId(this.currentGameId, uid);
      ProfilView.render();
      HeaderView.render();
      close();
      ToastView.show("UID enregistré");
    });

    input?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        saveBtn?.click();
      }
    });
  }
  static open(gameId) {
    this.currentGameId = gameId;
    const modal = document.getElementById("uid-modal");
    const game = GameModel.games.find((g) => g.id === gameId);
    const gameEl = document.getElementById("uid-modal-game");
    const input = document.getElementById("uid-input");
    if (gameEl) gameEl.textContent = game?.name || gameId;
    if (input) {
      input.value = UserModel.getGameId(gameId) || "";
      setTimeout(() => input.focus(), 150);
    }
    ModalAnimation.open(modal);
  }
}

class ProfilController {
  static init() {
    UIDModal.init();
    const pageProfil = document.getElementById("page-profil");
    if (pageProfil) {
      pageProfil.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action='uid']");
        if (btn) {
          UIDModal.open(btn.dataset.gameId);
          return;
        }
      });
    }

    const walletGrid = document.getElementById("wallet-games-grid");
    if (walletGrid) {
      walletGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".wallet-game-card");
        if (card) {
          const gameId = card.dataset.gameId;
          if (card.dataset.action === "uid") {
            UIDModal.open(gameId);
            return;
          }
          NavigationController.showDetail(gameId);
        }
      });
    }

    document.getElementById("btn-wallet-recharge")?.addEventListener("click", () => {
      const amount = prompt("Montant à recharger (Ar)", "10000");
      if (amount !== null && !isNaN(amount) && Number(amount) > 0) {
        UserModel.addBalance(Number(amount));
        HeaderView.render();
        ToastView.show("Recharge effectuée");
      }
    });
    document.getElementById("btn-wallet-withdraw")?.addEventListener("click", () => {
      ToastView.show("Retrait bientôt disponible");
    });

    document.querySelectorAll(".menu-item").forEach((item) => {
      item.addEventListener("click", () => {
        const action = item.dataset.action;
        switch (action) {
          case "settings":
            ToastView.show("Paramètres bientôt disponibles");
            break;
          case "notifications":
            ToastView.show("Notifications bientôt disponibles");
            break;
      case "logout":
        if (confirm("Voulez-vous vraiment vous déconnecter ?")) {
          UserModel.logout();
          AuthModel.logout();
          ToastView.show("Déconnexion réussie");
          HeaderView.render();
          CartView.render();
          ModalAnimation.open(document.getElementById("auth-gate"));
          document.body.style.overflow = "hidden";
          const walletGrid = document.getElementById("wallet-games-grid");
          if (walletGrid) walletGrid.innerHTML = "";
          const uidsList = document.getElementById("uids-list");
          if (uidsList) uidsList.innerHTML = "";
        }
        break;
        }
      });
    });
  }
}

class HistoriqueController {
  static init() {
    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".filter-tab").forEach((t) => {
          t.classList.remove("active", "bg-neutral-900", "text-white", "border-neutral-900");
          t.classList.add("bg-white", "dark:bg-neutral-950", "border-instagram-border", "dark:border-neutral-800");
        });
        tab.classList.add("active", "bg-neutral-900", "dark:bg-white", "text-white", "dark:text-neutral-900", "border-neutral-900", "dark:border-white");
        tab.classList.remove("bg-white", "dark:bg-neutral-950", "border-instagram-border", "dark:border-neutral-800");
        HistoriqueView.render(tab.dataset.filter);
        HeaderView.updateHistoryBadge();
      });
    });

    const historyList = document.getElementById("history-list");
    if (historyList) {
      historyList.addEventListener("click", async (e) => {
        const copyBtn = e.target.closest(".copy-order-btn");
        if (copyBtn) {
          try {
            await navigator.clipboard.writeText(copyBtn.dataset.text);
            ToastView.show("Commande copiée");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
        const copyUid = e.target.closest(".copy-uid-btn");
        if (copyUid) {
          try {
            await navigator.clipboard.writeText(copyUid.dataset.text);
            ToastView.show("UID copié");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
      });
    }
  }
}

class CartController {
  static open() {
    const cartDrawer = document.getElementById("cart-drawer");
    const cartOverlay = document.getElementById("cart-overlay");
    if (!cartDrawer || !cartOverlay) return;
    CartView.render();
    cartDrawer.classList.remove("translate-x-full");
    cartOverlay.classList.remove("hidden");
    setTimeout(() => cartOverlay.classList.add("opacity-100"), 10);
    document.body.style.overflow = "hidden";
  }

  static close() {
    const cartDrawer = document.getElementById("cart-drawer");
    const cartOverlay = document.getElementById("cart-overlay");
    if (!cartDrawer || !cartOverlay) return;
    cartOverlay.classList.remove("opacity-100");
    setTimeout(() => cartOverlay.classList.add("hidden"), 300);
    cartDrawer.classList.add("translate-x-full");
    document.body.style.overflow = "";
  }

  static verifyPlayer(btn) {
    const section = btn.closest("[data-credentials-game]");
    if (!section) return;
    const gameId = section.dataset.credentialsGame;
    const input = section.querySelector(".player-id-input");
    const error = section.querySelector(".player-id-error");
    const uid = (input?.value || "").trim();
    error?.classList.add("hidden");
    input?.classList.remove("border-red-500", "border-instagram-green", "dark:border-instagram-green");
    if (!/^\d{8,}$/.test(uid)) {
      input?.classList.add("border-red-500");
      error?.classList.remove("hidden");
      return;
    }
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader-circle" class="w-4 h-4 animate-spin"></i>';
    btn.classList.add("opacity-70", "cursor-not-allowed");
    try { lucide.createIcons(); } catch (e) {}
    setTimeout(() => {
      const nickname = PlayerLookupModel.getNickname(gameId, uid);
      UserModel.setGameId(gameId, uid);
      UserModel.setGameNickname(gameId, nickname);
      CartModel.items.forEach((item) => {
        if (item.gameId === gameId) {
          item.uid = uid;
          item.nickname = nickname;
        }
      });
      Storage.save();
      const scroller = document.getElementById("cart-items");
      const scrollTop = scroller ? scroller.scrollTop : 0;
      CartView.render();
      if (scroller) scroller.scrollTop = scrollTop;
      ToastView.show("Player ID vérifié");
    }, 600);
  }

  static init() {
    document.getElementById("btn-cart-header")?.addEventListener("click", () => this.open());
    document.getElementById("btn-close-cart")?.addEventListener("click", () => this.close());
    document.getElementById("cart-overlay")?.addEventListener("click", () => this.close());

    const cartItems = document.getElementById("cart-items");
    if (cartItems) {
      cartItems.addEventListener("click", (e) => {
        const verifyBtn = e.target.closest(".verify-player-btn");
        if (verifyBtn) {
          this.verifyPlayer(verifyBtn);
          return;
        }
        const removeBtn = e.target.closest(".cart-remove-btn");
        if (removeBtn) {
          CartModel.removeItem(removeBtn.dataset.productId);
          CartView.render();
          ToastView.show("Retiré du panier");
          return;
        }
        const qtyBtn = e.target.closest(".cart-qty-btn");
        if (qtyBtn) {
          const action = qtyBtn.dataset.action;
          if (action === "inc") {
            CartModel.updateQuantity(qtyBtn.dataset.productId, 1);
          } else if (action === "dec") {
            CartModel.updateQuantity(qtyBtn.dataset.productId, -1);
          }
          CartView.render();
          return;
        }
      });
      cartItems.addEventListener("input", (e) => {
        const input = e.target.closest(".player-id-input");
        if (!input) return;
        const section = input.closest("[data-credentials-game]");
        input.classList.remove("border-red-500", "border-instagram-green", "dark:border-instagram-green");
        input.classList.add("border-instagram-border", "dark:border-neutral-700");
        section?.querySelector(".player-id-error")?.classList.add("hidden");
        const feedback = section?.querySelector(".player-verified");
        feedback?.classList.add("hidden");
        feedback?.classList.remove("flex");
      });
    }

    document.getElementById("btn-clear-cart")?.addEventListener("click", () => {
      if (CartModel.items.length === 0) {
        ToastView.show("Panier vide");
        return;
      }
      if (confirm("Vider le panier ?")) {
        CartModel.clear();
        CartView.render();
        ToastView.show("Panier vidé");
      }
    });

    document.getElementById("btn-checkout")?.addEventListener("click", () => {
      if (CartModel.items.length === 0) {
        ToastView.show("Panier vide");
        return;
      }
      const missingUid = CartModel.items.find((item) => !item.uid || item.uid.trim() === "");
      if (missingUid) {
        ToastView.show("Vérifiez votre Player ID");
        CartView.focusCredentials(missingUid.gameId);
        return;
      }
      const total = CartModel.total;
      if (UserModel.balanceAr < total) {
        const confirmRecharge = confirm(`Solde insuffisant (${UserModel.balanceAr.toLocaleString("fr-FR")} Ar). Voulez-vous recharger maintenant ?`);
        if (confirmRecharge) {
          const amount = prompt("Montant à recharger (Ar)", String(Math.max(total - UserModel.balanceAr, 5000)));
          if (amount !== null && !isNaN(amount) && Number(amount) > 0) {
            UserModel.addBalance(Number(amount));
            HeaderView.render();
            ToastView.show("Recharge effectuée");
            if (UserModel.balanceAr >= total) {
              // proceed
            } else {
              ToastView.show("Solde toujours insuffisant");
              return;
            }
          } else {
            return;
          }
        } else {
          return;
        }
      }
      CartModel.items.forEach((item) => {
        const order = new Order(
          "ORD-" + Date.now() + "-" + Math.random().toString(36).substr(2, 6).toUpperCase(),
          item.gameId,
          item.productName,
          item.productId,
          item.quantity,
          item.price * item.quantity,
          item.uid,
          "pending"
        );
        OrderStoreModel.addOrder(order);
      });
      UserModel.balanceAr -= total;
      Storage.save();
      HeaderView.render();
      ToastView.show("Commande validée - Paiement en cours");
      CartModel.clear();
      CartView.render();
      this.close();
      NavigationController.navigate("historique");
      HistoriqueView.render("all");
      HeaderView.updateHistoryBadge();
    });
  }
}

class AIController {
  static init() {
    const btnOpen = document.getElementById("btn-ai-assistant");
    const modal = document.getElementById("ai-modal");
    const overlay = document.getElementById("ai-modal-overlay");
    const btnClose = document.getElementById("btn-close-ai");
    const input = document.getElementById("ai-input");
    const sendBtn = document.getElementById("btn-send-ai");
    const panel = modal?.querySelector(".modal-panel-centered");
    let lockedScrollY = 0;

    const lockScroll = () => {
      lockedScrollY = window.scrollY || document.documentElement.scrollTop;
      document.body.style.position = "fixed";
      document.body.style.top = `-${lockedScrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
    };

    const unlockScroll = () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, lockedScrollY);
    };

    const syncViewport = () => {
      if (!modal || modal.classList.contains("hidden")) return;
      const viewport = window.visualViewport;
      const height = viewport ? viewport.height : window.innerHeight;
      const top = viewport ? viewport.offsetTop : 0;
      modal.style.top = `${top}px`;
      modal.style.bottom = "auto";
      modal.style.height = `${height}px`;
      if (panel) {
        panel.style.maxHeight = `${Math.max(200, Math.min(height - 32, window.innerHeight * 0.8))}px`;
      }
    };

    const resetViewport = () => {
      if (!modal) return;
      modal.style.top = "";
      modal.style.bottom = "";
      modal.style.height = "";
      if (panel) panel.style.maxHeight = "";
    };

    const open = () => {
      ModalAnimation.open(modal);
      lockScroll();
      syncViewport();
      setTimeout(() => {
        input.focus();
        setTimeout(syncViewport, 350);
      }, 300);
    };
    const close = () => {
      modal.classList.add("hidden");
      input?.blur();
      resetViewport();
      unlockScroll();
    };

    window.visualViewport?.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);

    btnOpen?.addEventListener("click", open);
    overlay?.addEventListener("click", close);
    btnClose?.addEventListener("click", close);

    const send = () => {
      const text = input.value.trim();
      if (!text) return;
      AIView.addMessage(text, true);
      input.value = "";
      setTimeout(() => {
        const response = AIController.getResponse(text);
        AIView.addMessage(response);
      }, 600);
    };

    sendBtn?.addEventListener("click", send);
    input?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") send();
    });
  }

  static getResponse(text) {
    const lower = text.toLowerCase();
    const pending = OrderStoreModel.orders.filter((o) => o.status === "pending").length;
    const balance = UserModel.balanceAr.toLocaleString("fr-FR");
    const cartCount = CartModel.count;

    if (lower.includes("solde") || lower.includes("balance")) {
      return `Ton solde actuel : ${balance} Ar. Diamants : ${UserModel.diamonds}.`;
    }
    if (lower.includes("panier")) {
      return cartCount > 0
        ? `Tu as ${cartCount} article(s) dans ton panier. Total : ${CartModel.total.toLocaleString("fr-FR")} Ar.`
        : "Ton panier est vide.";
    }
    if (lower.includes("commande") || lower.includes("historique")) {
      return pending > 0
        ? `Tu as ${pending} commande(s) en attente. Vérifie dans l'onglet Historique.`
        : "Aucune commande en attente pour le moment.";
    }
    if (lower.includes("free fire") || lower.includes("ff")) {
      return `Pour Free Fire (${balance} Ar disponible) :\n1. Accueil > Free Fire\n2. Choisis ton pack\n3. Ajoute au panier avec ton UID (${UserModel.getGameId("freefire") || "non renseigné"})\n4. Valide ta commande`;
    }
    if (lower.includes("pubg") || lower.includes("uc")) {
      return `Pour PUBG Mobile :\n1. Accueil > PUBG Mobile\n2. Choisis tes UC\n3. Ajoute au panier avec ton UID (${UserModel.getGameId("pubg") || "non renseigné"})\n4. Valide ta commande`;
    }
    if (lower.includes("mobile legend") || lower.includes("mlbb") || lower.includes("ml")) {
      return `Pour Mobile Legends :\n1. Accueil > Mobile Legends\n2. Choisis ton pack\n3. Ajoute au panier avec ton Player ID (${UserModel.getGameId("mlbb") || "non renseigné"})\n4. Valide ta commande`;
    }
    if (lower.includes("recharg") || lower.includes("acheter")) {
      return "Pour recharger : sélectionne ton jeu sur l'accueil, choisis le montant, ajoute au panier et valide avec ton UID. Si ton solde est insuffisant, tu peux recharger depuis ton profil.";
    }
    if (lower.includes("uid") || lower.includes("id joueur")) {
      return "Ton UID se renseigne dans Compte > Mes identifiants. Sans UID, impossible d'ajouter au panier.";
    }
    return `Je suis là pour t'aider !\nSolde: ${balance} Ar | Panier: ${cartCount} article(s) | En attente: ${pending}\nDis-moi ton jeu et le montant souhaité.`;
  }
}

class AuthController {
  static init() {
    const gate = document.getElementById("auth-gate");
    if (AuthModel.currentUser) {
      gate?.classList.add("hidden");
      document.body.style.overflow = "";
    } else {
      ModalAnimation.open(gate);
      document.body.style.overflow = "hidden";
    }

    const overlay = document.getElementById("auth-modal-overlay");
    const closeBtn = document.getElementById("btn-close-auth");
    const close = () => {
      gate?.classList.add("hidden");
      document.body.style.overflow = "";
    };
    overlay?.addEventListener("click", close);
    closeBtn?.addEventListener("click", close);

    const errorBox = document.getElementById("auth-error");
    const errorMessage = document.getElementById("auth-error-message");
    const showAuthError = (message) => {
      if (!errorBox || !errorMessage) return;
      errorMessage.textContent = message;
      errorBox.classList.remove("hidden");
      errorBox.classList.add("flex");
    };
    const hideAuthError = () => {
      errorBox?.classList.add("hidden");
      errorBox?.classList.remove("flex");
    };
    const setFieldError = (el, message) => {
      if (!el) return;
      el.textContent = message;
      el.classList.remove("hidden");
      el.parentElement?.querySelector("input")?.classList.add("input-invalid");
    };
    const clearFieldError = (el) => {
      if (!el) return;
      el.classList.add("hidden");
      el.parentElement?.querySelector("input")?.classList.remove("input-invalid");
    };

    document.querySelectorAll("#auth-gate input").forEach((input) => {
      input.addEventListener("input", () => {
        hideAuthError();
        input.classList.remove("input-invalid");
        clearFieldError(input.parentElement?.querySelector("p[id$='-error']"));
      });
    });

    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        hideAuthError();
        document.querySelectorAll(".auth-tab").forEach((t) => {
          t.classList.remove("active", "bg-white", "dark:bg-neutral-950", "text-instagram-text", "dark:text-neutral-100", "shadow-sm");
          t.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
        });
        tab.classList.add("active", "bg-white", "dark:bg-neutral-950", "text-instagram-text", "dark:text-neutral-100", "shadow-sm");
        tab.classList.remove("text-instagram-textSecondary", "dark:text-neutral-400");
        if (tab.dataset.tab === "login") {
          const loginDiv = document.getElementById("auth-login");
          const regDiv = document.getElementById("auth-register");
          regDiv?.classList.add("hidden");
          loginDiv?.classList.remove("hidden");
          loginDiv?.classList.remove("animate-fade-in");
          void loginDiv?.offsetWidth;
          loginDiv?.classList.add("animate-fade-in");
        } else {
          const loginDiv = document.getElementById("auth-login");
          const regDiv = document.getElementById("auth-register");
          loginDiv?.classList.add("hidden");
          regDiv?.classList.remove("hidden");
          regDiv?.classList.remove("animate-fade-in");
          void regDiv?.offsetWidth;
          regDiv?.classList.add("animate-fade-in");
        }
      });
    });

    document.querySelectorAll(".auth-tab.active").forEach((t) => {
      t.classList.add("bg-white", "dark:bg-neutral-950", "text-instagram-text", "dark:text-neutral-100", "shadow-sm");
      t.classList.remove("text-instagram-textSecondary", "dark:text-neutral-400");
    });
    document.querySelectorAll(".auth-tab:not(.active)").forEach((t) => {
      t.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
    });

    document.getElementById("btn-login")?.addEventListener("click", () => {
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const emailErr = document.getElementById("login-email-error");
      const passErr = document.getElementById("login-password-error");
      hideAuthError();
      let hasError = false;
      if (!email) {
        setFieldError(emailErr, "Veuillez saisir votre adresse email.");
        hasError = true;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailErr, "Adresse email invalide.");
        hasError = true;
      } else {
        clearFieldError(emailErr);
      }
      if (!password) {
        setFieldError(passErr, "Veuillez saisir votre mot de passe.");
        hasError = true;
      } else {
        clearFieldError(passErr);
      }
      if (hasError) return;
      try {
        AuthModel.login({ email, password });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Connexion réussie");
      } catch (e) {
        const message = e.message || "Connexion impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("incorrect")) {
          const userExists = AuthModel.users.some((u) => u.email === email.toLowerCase());
          if (userExists) {
            setFieldError(passErr, "Mot de passe incorrect.");
          } else {
            setFieldError(emailErr, "Aucun compte ne correspond à cet email.");
          }
        } else {
          showAuthError(message);
        }
      }
    });

    document.getElementById("btn-register")?.addEventListener("click", () => {
      const name = document.getElementById("register-name").value.trim();
      const email = document.getElementById("register-email").value.trim();
      const password = document.getElementById("register-password").value;
      const nameErr = document.getElementById("register-name-error");
      const emailErr = document.getElementById("register-email-error");
      const passErr = document.getElementById("register-password-error");
      hideAuthError();
      let hasError = false;
      if (!name) {
        setFieldError(nameErr, "Veuillez saisir votre nom complet.");
        hasError = true;
      } else {
        clearFieldError(nameErr);
      }
      if (!email) {
        setFieldError(emailErr, "Veuillez saisir votre adresse email.");
        hasError = true;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailErr, "Adresse email invalide.");
        hasError = true;
      } else {
        clearFieldError(emailErr);
      }
      if (!password) {
        setFieldError(passErr, "Veuillez saisir votre mot de passe.");
        hasError = true;
      } else {
        clearFieldError(passErr);
      }
      if (hasError) return;
      try {
        AuthModel.register({ name, email, password, provider: "local" });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Compte créé avec succès");
      } catch (e) {
        const message = e.message || "Inscription impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("déjà utilisé")) {
          setFieldError(emailErr, message);
        } else {
          showAuthError(message);
        }
      }
    });

    document.getElementById("btn-google-login")?.addEventListener("click", () => {
      hideAuthError();
      try {
        const user = AuthModel.loginWithGoogle();
        if (user) {
          hideAuthError();
          document.getElementById("auth-gate")?.classList.add("hidden");
          document.body.style.overflow = "";
          UserModel.applyUser(user);
          HeaderView.render();
          ProfilView.render();
          ToastView.show("Connexion Google réussie");
        }
      } catch (e) {
        showAuthError(e.message || "Connexion Google impossible. Réessayez.");
      }
    });
  }
}

class ThemeController {
  static init() {
    const btn = document.getElementById("btn-theme-toggle");
    const html = document.documentElement;
    const saved = localStorage.getItem("theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (!saved && prefersDark)) {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
    
    btn?.addEventListener("click", () => {
      html.classList.toggle("dark");
      localStorage.setItem("theme", html.classList.contains("dark") ? "dark" : "light");
      try { lucide.createIcons(); } catch (e) {}
    });

    if (window.matchMedia) {
      try {
        window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
          if (!localStorage.getItem("theme")) {
            if (e.matches) html.classList.add("dark");
            else html.classList.remove("dark");
          }
        });
      } catch (e) {}
    }
  }
}

console.log("Controllers loaded");
