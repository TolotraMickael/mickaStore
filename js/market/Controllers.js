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
    if (pageId === "profil" && !AuthModel.currentUser) {
      ModalAnimation.open(document.getElementById("auth-gate"));
      document.body.style.overflow = "hidden";
      return;
    }
    document
      .querySelectorAll(".page")
      .forEach((p) => p.classList.remove("active"));
    const target = document.getElementById("page-" + pageId);
    if (target) {
      target.classList.add("active");
      target.classList.remove("animate-fade-in");
      void target.offsetWidth;
      target.classList.add("animate-fade-in");
    }

    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.page === pageId);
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
      case "comptes":
        AccountsView.render();
        AccountsView.renderSellerList();
        break;
    }
  }

  static showDetail(gameId) {
    GameModel.setGame(gameId);
    document
      .querySelectorAll(".page")
      .forEach((p) => p.classList.remove("active"));
    const target = document.getElementById("page-detail");
    if (target) {
      target.classList.add("active");
      target.classList.remove("animate-fade-in");
      void target.offsetWidth;
      target.classList.add("animate-fade-in");
    }
    document
      .querySelectorAll(".nav-item")
      .forEach((item) => item.classList.remove("active"));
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
    HomeCarousel.init();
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

    document
      .getElementById("games-show-more")
      ?.addEventListener("click", () => {
        HomeView.toggleMoreGames();
      });

    const appUrl =
      window.MICKASTORE_APP_URL || window.location.href.split("#")[0];
    const qr = document.getElementById("app-download-qr");
    if (qr) {
      qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=${encodeURIComponent(appUrl)}`;
    }
  }
}

class HomeCarousel {
  static currentIndex = 0;
  static timer = null;

  static init() {
    const carousel = document.querySelector(".home-carousel");
    if (!carousel) return;
    const slides = [...carousel.querySelectorAll(".home-slide")];
    const dots = [...carousel.querySelectorAll("[data-carousel-dot]")];
    if (slides.length < 2) return;

    const showSlide = (index) => {
      this.currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === this.currentIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === this.currentIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", String(active));
      });
    };
    const stop = () => window.clearInterval(this.timer);
    const start = () => {
      stop();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.timer = window.setInterval(
          () => showSlide(this.currentIndex + 1),
          5000,
        );
      }
    };

    carousel.addEventListener("click", (event) => {
      const gameButton = event.target.closest(".home-slide-cta");
      if (gameButton) {
        NavigationController.showDetail(gameButton.dataset.gameId);
        return;
      }
      if (event.target.closest("[data-carousel-prev]"))
        showSlide(this.currentIndex - 1);
      if (event.target.closest("[data-carousel-next]"))
        showSlide(this.currentIndex + 1);
      const dot = event.target.closest("[data-carousel-dot]");
      if (dot) showSlide(Number(dot.dataset.carouselDot));
      start();
    });
    carousel.addEventListener("mouseenter", stop);
    carousel.addEventListener("mouseleave", start);
    carousel.addEventListener("focusin", stop);
    carousel.addEventListener("focusout", start);
    showSlide(0);
    start();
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
            t.classList.remove(
              "active",
              "bg-instagram-blue",
              "text-white",
              "border-instagram-blue",
            );
            t.classList.add(
              "bg-white",
              "dark:bg-neutral-950",
              "border-instagram-border",
              "dark:border-neutral-800",
            );
          });
          tab.classList.add(
            "active",
            "bg-instagram-blue",
            "text-white",
            "border-instagram-blue",
          );
          tab.classList.remove(
            "bg-white",
            "dark:bg-neutral-950",
            "border-instagram-border",
            "dark:border-neutral-800",
          );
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
          const product = GameModel.currentGame?.products.find(
            (p) => p.id === productId,
          );
          if (product) {
            const uid = UserModel.getGameId(product.gameId);
            const nickname = UserModel.getGameNickname(product.gameId);
            CartModel.addItem(product, uid || "", nickname);
            CartController.open();
            ToastView.show(
              uid
                ? `${product.amount} ajouté au panier`
                : "Article ajouté - vérifiez votre Player ID",
            );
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

    document
      .getElementById("btn-wallet-recharge")
      ?.addEventListener("click", async () => {
        const amount = await MickaDialog.prompt({
          title: "Recharger le portefeuille",
          message: "Montant à recharger en Ariary.",
          inputType: "number",
          value: "10000",
          placeholder: "Ex: 10000",
          confirmText: "Recharger",
          required: true,
          validate: (value) =>
            Number(value) > 0 ? "" : "Saisissez un montant valide.",
        });
        if (amount === null) return;
        UserModel.addBalance(Number(amount));
        HeaderView.render();
        ToastView.show("Recharge effectuée");
      });
    document
      .getElementById("btn-wallet-withdraw")
      ?.addEventListener("click", () => {
        ToastView.show("Retrait bientôt disponible");
      });

    document.querySelectorAll(".menu-item").forEach((item) => {
      item.addEventListener("click", async () => {
        const action = item.dataset.action;
        switch (action) {
          case "settings":
            ToastView.show("Paramètres bientôt disponibles");
            break;
          case "notifications":
            NotificationController.open();
            break;
          case "sell":
            AccountsController.openSell();
            break;
          case "logout":
            if (
              await MickaDialog.confirm({
                title: "Déconnexion",
                message: "Voulez-vous vraiment vous déconnecter ?",
                confirmText: "Se déconnecter",
                danger: true,
              })
            ) {
              UserModel.logout();
              await AuthModel.logout();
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
        document
          .querySelectorAll(".filter-tab")
          .forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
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
        const reveal = e.target.closest(".tx-reveal-btn");
        if (reveal) {
          const target = document.getElementById(reveal.dataset.target);
          if (!target) return;
          const opening = target.classList.contains("hidden");
          target.classList.toggle("hidden");
          reveal.innerHTML = opening
            ? '<i data-lucide="eye-off" class="w-3.5 h-3.5"></i> Masquer mes accès secrets'
            : '<i data-lucide="key-round" class="w-3.5 h-3.5"></i> Afficher mes accès secrets';
          try {
            lucide.createIcons();
          } catch (err) {}
          return;
        }
        const copySecret = e.target.closest(".tx-copy-btn");
        if (copySecret) {
          try {
            await navigator.clipboard.writeText(
              decodeURIComponent(copySecret.dataset.copy || ""),
            );
            ToastView.show("Copié");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
        const copyAll = e.target.closest(".tx-copy-all-btn");
        if (copyAll) {
          const account = AccountStoreModel.find(copyAll.dataset.accountId);
          if (!account) return;
          const text = [
            "MickaStore — Accès " + account.game_type + " : " + account.title,
            "Méthode : " + account.login_method,
            "Email : " + account.account_email,
            "Mot de passe : " + account.account_password,
            account.recovery_email
              ? "Email de récupération : " + account.recovery_email
              : "",
            account.backup_email
              ? "Email de secours : " + account.backup_email
              : "",
          ]
            .filter(Boolean)
            .join("\n");
          try {
            await navigator.clipboard.writeText(text);
            ToastView.show("Accès copiés");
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
    input?.classList.remove(
      "border-red-500",
      "border-instagram-green",
      "dark:border-instagram-green",
    );
    if (!/^\d{8,}$/.test(uid)) {
      input?.classList.add("border-red-500");
      error?.classList.remove("hidden");
      return;
    }
    btn.disabled = true;
    btn.innerHTML =
      '<i data-lucide="loader-circle" class="w-4 h-4 animate-spin"></i>';
    btn.classList.add("opacity-70", "cursor-not-allowed");
    try {
      lucide.createIcons();
    } catch (e) {}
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
    document
      .getElementById("btn-cart-header")
      ?.addEventListener("click", () => this.open());
    document
      .getElementById("btn-close-cart")
      ?.addEventListener("click", () => this.close());
    document
      .getElementById("cart-overlay")
      ?.addEventListener("click", () => this.close());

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
          if (removeBtn.dataset.productId.startsWith("account-")) {
            AccountsView.render();
            ToastView.show("Compte retiré — réservation annulée");
          } else {
            ToastView.show("Retiré du panier");
          }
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
        input.classList.remove(
          "border-red-500",
          "border-instagram-green",
          "dark:border-instagram-green",
        );
        input.classList.add(
          "border-instagram-border",
          "dark:border-neutral-700",
        );
        section?.querySelector(".player-id-error")?.classList.add("hidden");
        const feedback = section?.querySelector(".player-verified");
        feedback?.classList.add("hidden");
        feedback?.classList.remove("flex");
      });
    }

    document
      .getElementById("btn-clear-cart")
      ?.addEventListener("click", async () => {
        if (CartModel.items.length === 0) {
          ToastView.show("Panier vide");
          return;
        }
        const confirmed = await MickaDialog.confirm({
          title: "Vider le panier",
          message:
            "Tous les articles seront retirés. Les réservations de comptes seront annulées.",
          confirmText: "Vider le panier",
          danger: true,
        });
        if (!confirmed) return;
        const hadAccounts = CartModel.hasAccounts;
        CartModel.clear();
        CartView.render();
        if (hadAccounts) AccountsView.render();
        ToastView.show("Panier vidé");
      });

    document.getElementById("btn-checkout")?.addEventListener("click", async () => {
      if (CartModel.items.length === 0) {
        ToastView.show("Panier vide");
        return;
      }
      if (CartModel.hasAccounts) {
        if (!AuthModel.currentUser) {
          this.close();
          ModalAnimation.open(document.getElementById("auth-gate"));
          document.body.style.overflow = "hidden";
          return;
        }
        AccountStoreModel.expireReservations();
        const unavailable = CartModel.accountItems.find((item) => {
          const account = AccountStoreModel.find(item.accountId);
          return !account || account.status !== "reserve";
        });
        if (unavailable) {
          CartView.render();
          ToastView.show("Une réservation a expiré — vérifiez votre panier");
          return;
        }
        this.close();
        window.location.href = "./checkout.html";
        return;
      }
      const missingUid = CartModel.items.find(
        (item) => !item.uid || item.uid.trim() === "",
      );
      if (missingUid) {
        ToastView.show("Vérifiez votre Player ID");
        CartView.focusCredentials(missingUid.gameId);
        return;
      }
      const total = CartModel.total;
      if (UserModel.balanceAr < total) {
        const confirmRecharge = await MickaDialog.confirm({
          title: "Solde insuffisant",
          message: `Votre solde est de ${UserModel.balanceAr.toLocaleString("fr-FR")} Ar. Voulez-vous recharger maintenant ?`,
          confirmText: "Recharger",
        });
        if (!confirmRecharge) return;
        const amount = await MickaDialog.prompt({
          title: "Recharger le portefeuille",
          message: "Montant à recharger en Ariary.",
          inputType: "number",
          value: String(Math.max(total - UserModel.balanceAr, 5000)),
          placeholder: "Ex: 10000",
          confirmText: "Recharger",
          required: true,
          validate: (value) =>
            Number(value) > 0 ? "" : "Saisissez un montant valide.",
        });
        if (amount === null) return;
        UserModel.addBalance(Number(amount));
        HeaderView.render();
        ToastView.show("Recharge effectuée");
        if (UserModel.balanceAr < total) {
          ToastView.show("Solde toujours insuffisant");
          return;
        }
      }
      CartModel.items.forEach((item) => {
        const order = new Order(
          "ORD-" +
            Date.now() +
            "-" +
            Math.random().toString(36).substr(2, 6).toUpperCase(),
          item.gameId,
          item.productName,
          item.productId,
          item.quantity,
          item.price * item.quantity,
          item.uid,
          "pending",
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
  static get state() {
    if (!this._state) {
      this._state = { lastGame: null, lastIntent: null, awaiting: null };
    }
    return this._state;
  }

  static init() {
    const btnOpen = document.getElementById("btn-ai-assistant");
    const modal = document.getElementById("ai-modal");
    const overlay = document.getElementById("ai-modal-overlay");
    const btnClose = document.getElementById("btn-close-ai");
    const input = document.getElementById("ai-input");
    const sendBtn = document.getElementById("btn-send-ai");
    const suggestions = document.getElementById("ai-suggestions");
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
      this.renderSuggestions();
      setTimeout(() => {
        input?.focus();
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

    const send = (preset) => {
      const text = (
        typeof preset === "string" ? preset : input?.value || ""
      ).trim();
      if (!text) return;
      AIView.addMessage(text, true);
      if (input) input.value = "";
      input?.focus();
      this._typing = (this._typing || 0) + 1;
      AIView.showTyping();
      this._queue = (this._queue || Promise.resolve()).then(
        () =>
          new Promise((resolve) => {
            let reply;
            try {
              reply = this.getResponse(text);
            } catch (e) {
              reply = this.reply(
                "Désolé, je n'ai pas pu traiter ta demande. Réessaie ou contacte le support.",
              );
            }
            const delay = Math.min(1600, 420 + reply.text.length * 6);
            setTimeout(() => {
              AIView.addMessage(reply.text);
              this._typing = Math.max(0, (this._typing || 1) - 1);
              if (this._typing === 0) AIView.hideTyping();
              this.renderSuggestions(reply.suggestions);
              resolve();
            }, delay);
          }),
      );
    };

    sendBtn?.addEventListener("click", () => send());
    input?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        send();
      }
    });
    suggestions?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-ai-suggestion]");
      if (!chip) return;
      send(chip.dataset.aiSuggestion || chip.textContent.trim());
    });

    this.renderSuggestions();
  }

  static getResponse(text) {
    const raw = String(text || "").trim();
    const lower = this.norm(raw);
    const state = this.state;
    const previousAwaiting = state.awaiting;
    state.awaiting = null;
    const detected = this.detectGame(lower);
    if (detected) state.lastGame = detected;
    const gameId = detected || state.lastGame;
    const game = gameId ? this.gameData(gameId) : null;
    const firstName = this.firstName();
    const hello = firstName ? ` ${firstName}` : "";

    if (!lower) {
      return this.reply(
        "Je n'ai rien reçu. Écris-moi ta question et je t'aide tout de suite.",
      );
    }

    if (
      /^(bonjour|bonsoir|salut|hello|hi|hey|coucou|yo|salama|manao ahoana|ahoana)\b/.test(
        lower,
      ) &&
      lower.length <= 32 &&
      !this.has(lower, [
        "prix",
        "combien",
        "payer",
        "acheter",
        "commande",
        "panier",
        "solde",
        "compte",
      ])
    ) {
      return this.reply(
        this.pick([
          `Bonjour${hello} ! Content de te voir. Je peux t'aider à acheter des diamants/UC, trouver un compte, suivre une commande, payer ou vendre un compte. Dis-moi ce que tu cherches.`,
          `Salut${hello} ! Je suis là pour t'aider sur MickaStore : recharges, comptes de jeux, paiements et suivi. Pose-moi ta question.`,
        ]),
        { intent: "greeting" },
      );
    }

    if (
      this.has(lower, ["merci", "misaotra", "thanks", "thank you", "mrc"]) ||
      /^(super|parfait|genial|cool|top|nickel|impeccable)\b/.test(lower)
    ) {
      return this.reply(
        this.pick([
          `Avec plaisir${hello} ! Si tu as une autre question, je suis là.`,
          `C'est noté${hello}. N'hésite pas si tu veux comparer les prix ou suivre une commande.`,
        ]),
        { intent: "thanks" },
      );
    }

    if (
      this.has(lower, [
        "au revoir",
        "a bientot",
        "bonne nuit",
        "veloma",
        "ciao",
        "bye",
      ]) ||
      /\b(a plus|adieu)\b/.test(lower)
    ) {
      return this.reply(
        this.pick([
          `À bientôt${hello} ! Merci d'avoir utilisé MickaStore.`,
          `Au revoir${hello}. Bon jeu, et reviens quand tu veux.`,
        ]),
        { intent: "goodbye" },
      );
    }

    if (
      this.has(lower, [
        "ca va",
        "comment vas tu",
        "comment tu vas",
        "comment allez",
        "ahoana ianao",
        "manao ahoana ianao",
      ]) ||
      /\b(vita|mety)\b/.test(lower)
    ) {
      return this.reply(
        "Ça va très bien, merci ! Je suis prêt à t'aider. Et toi ? Si tu as une question sur une recharge, un compte ou un paiement, dis-moi.",
        { intent: "smalltalk" },
      );
    }

    if (
      this.has(lower, [
        "qui es tu",
        "tu es qui",
        "ton nom",
        "comment tu t appelles",
        "presente toi",
        "c est quoi mickastore",
        "mickastore c est quoi",
        "qui a cree mickastore",
        "createur",
        "fondateur",
        "tu es un robot",
        "tu es humain",
      ])
    ) {
      return this.reply(
        "Je suis l'assistant virtuel de MickaStore. Je connais les jeux, les prix, les moyens de paiement Mobile Money, la vente et l'achat de comptes, ainsi que le suivi des commandes. Je réponds en français et je peux aussi comprendre un peu le malgache.",
        { intent: "identity" },
      );
    }

    if (
      this.has(lower, [
        "rembours",
        "arnaque",
        "escroc",
        "voleur",
        "plainte",
        "litige",
        "signaler",
        "commande perdue",
        "probleme avec ma commande",
        "pas recu",
        "jamais recu",
      ])
    ) {
      return this.reply(
        `Je comprends ton inquiétude${hello}. Pour une réclamation ou un remboursement, il faut vérifier la transaction avec l'administrateur.\n\nEnvoie ton nom, ton numéro, l'ID de commande ou la référence SMS au support : ${typeof ADMIN_SMS_PHONE !== "undefined" ? ADMIN_SMS_PHONE : "034 80 970 30"}.\n\nJe ne peux pas valider un remboursement moi-même, mais je peux t'aider à retrouver les informations de ta commande.`,
        {
          intent: "complaint",
          suggestions: [
            "Suivre ma commande",
            "Contacter le support",
            "Comment payer ?",
            "Voir les prix",
          ],
        },
      );
    }

    if (/\b(nul|idiot|stupide|inutile|merde|degage|fuck)\b/.test(lower)) {
      return this.reply(
        "Je préfère rester utile plutôt que de répondre à ça. Si quelque chose ne va pas, explique-moi le problème et je vais chercher une solution avec toi.",
        {
          intent: "frustration",
          suggestions: [
            "Contacter le support",
            "Suivre ma commande",
            "Signaler un problème",
            "Voir les prix",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "aide",
        "help",
        "menu",
        "que peux tu faire",
        "tu peux faire quoi",
        "comment ca marche",
        "je suis perdu",
        "je ne sais pas",
        "je sais pas",
        "explique moi",
        "guide moi",
        "vonjeo",
      ])
    ) {
      return this.reply(
        "Voici ce que je peux faire :\n1. Donner les prix et guider un achat de diamants/UC\n2. Aider à acheter ou vendre un compte de jeu\n3. Expliquer les paiements Mobile Money\n4. Suivre une commande ou une transaction\n5. Aider avec le solde, l'UID, la connexion et la sécurité\n\nÉcris ta question ou choisis une suggestion.",
        { intent: "help" },
      );
    }

    if (
      this.has(lower, [
        "contact",
        "support",
        "parler a un humain",
        "joindre",
        "whatsapp",
        "numero de l admin",
        "contacter l admin",
        "service client",
        "numero de telephone",
        "numero support",
        "ton numero",
        "votre numero",
        "telephone",
        "appeler",
        "admin",
      ])
    ) {
      return this.reply(
        `Tu peux joindre le support MickaStore au ${typeof ADMIN_SMS_PHONE !== "undefined" ? ADMIN_SMS_PHONE : "034 80 970 30"}.\n\nPour aller plus vite, prépare : ton nom, ton numéro, l'ID de commande ou la référence SMS, et une capture du ticket de paiement si c'est un achat de compte.`,
        {
          intent: "contact",
          suggestions: [
            "Suivre ma commande",
            "Comment payer ?",
            "Vendre un compte",
            "Voir les prix",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "creer un compte",
        "inscription",
        "s inscrire",
        "register",
        "connexion",
        "connecter",
        "login",
        "mot de passe",
        "password",
        "deconnexion",
        "deconnecter",
        "google",
      ])
    ) {
      return this.reply(
        `Pour te connecter ou créer un compte : utilise l'écran de connexion avec ton email et ton mot de passe, ou l'option Google.\n\nTon compte MickaStore garde ton solde, ton panier et ton historique. Pour te déconnecter : Profil > Déconnexion.\n\nSi tu as oublié ton mot de passe, contacte le support au ${typeof ADMIN_SMS_PHONE !== "undefined" ? ADMIN_SMS_PHONE : "034 80 970 30"} : il n'y a pas de réinitialisation automatique.`,
        {
          intent: "auth",
          suggestions: [
            "Mon profil",
            "Comment payer ?",
            "Contacter le support",
            "Voir les prix",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "vendre un compte",
        "vendre mon compte",
        "vendre mes comptes",
        "vendeur",
        "mettre en vente",
        "publier une annonce",
        "publier mon compte",
        "je veux vendre",
        "mivarotra",
      ]) ||
      lower === "vendre" ||
      lower === "vends" ||
      (this.has(lower, ["vendre", "vends", "sell"]) &&
        this.has(lower, [
          "compte",
          "jeu",
          "free fire",
          "freefire",
          "pubg",
          "mobile legends",
          "mlbb",
        ]))
    ) {
      return this.reply(
        "Pour vendre un compte :\n1. Connecte-toi à ton compte MickaStore.\n2. Va dans Profil > Vendre un compte (ou Boutique > Vendre).\n3. Renseigne le jeu, le titre, la description, le prix, la méthode de connexion et les emails de récupération.\n4. Ajoute des captures comme preuves et ton numéro Mobile Money (034/033/032...).\n5. L'admin teste le compte puis le publie dans la boutique.\n\nQuand il est vendu, ton transfert Mobile Money est envoyé sur ton numéro.",
        {
          intent: "sell",
          suggestions: [
            "Vendre un compte",
            "Comptes disponibles",
            "Comment payer ?",
            "Contacter le support",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "mon compte",
        "mon profil",
        "profil",
        "parametre",
        "mode sombre",
        "mode clair",
        "theme",
        "notification",
        "avatar",
        "modifier mon nom",
        "changer de nom",
      ])
    ) {
      return this.reply(
        "Ton espace Profil contient ton solde, le bouton Dépôt, tes UIDs, tes notifications, l'option Vendre un compte et la déconnexion.\n\nLe mode sombre/clair se change avec l'icône lune/soleil en haut à droite.",
        {
          intent: "profile",
          suggestions: [
            "Mon solde",
            "Mon UID",
            "Vendre un compte",
            "Comment payer ?",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "uid",
        "player id",
        "identifiant",
        "id joueur",
        "pseudo",
        "nickname",
        "compte de jeu",
      ])
    ) {
      const ff = UserModel.getGameId("freefire");
      const pubg = UserModel.getGameId("pubg");
      const mlbb = UserModel.getGameId("mlbb");
      return this.reply(
        `Ton UID / Player ID est l'identifiant de ton compte dans le jeu. Il sert à envoyer la recharge au bon joueur.\n\n• Free Fire : ${ff || "non renseigné"}\n• PUBG Mobile : ${pubg || "non renseigné"}\n• Mobile Legends : ${mlbb || "non renseigné"}\n\nPour le modifier : Profil > Mes identifiants > clique sur le jeu. Il doit contenir au moins 8 chiffres. Sans UID valide, impossible de valider une recharge.`,
        {
          intent: "uid",
          suggestions: [
            "Mon panier",
            "Voir les prix",
            "Comment acheter ?",
            "Mon profil",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "ou est",
        "comment aller",
        "trouver",
        "navigation",
        "onglet",
        "barre du bas",
      ]) &&
      !this.has(lower, ["commande", "transaction", "paiement", "solde"])
    ) {
      return this.reply(
        "Utilise la barre du bas :\n• Accueil : les jeux et recharges\n• Historique : tes commandes et transactions\n• Boutique : les comptes de jeux à vendre\n• Panier : tes achats en cours\n• Profile : ton solde, tes UIDs et tes paramètres\n\nPour un jeu : Accueil > choisis le jeu. Pour un compte : Boutique > choisis le compte.",
        {
          intent: "navigation",
          suggestions: [
            "Voir les prix",
            "Comptes disponibles",
            "Suivre ma commande",
            "Mon profil",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "compte a vendre",
        "comptes disponibles",
        "acheter un compte",
        "acheter des comptes",
        "marketplace",
        "boutique des comptes",
        "compte disponible",
        "cherche un compte",
        "trouver un compte",
      ]) ||
      lower === "compte" ||
      lower === "comptes" ||
      (this.has(lower, ["compte", "comptes"]) &&
        this.has(lower, [
          "acheter",
          "disponible",
          "prix",
          "reserver",
          "free fire",
          "freefire",
          "pubg",
          "mobile legends",
          "mlbb",
        ]))
    ) {
      return this.accountAnswer(gameId, lower);
    }

    if (this.has(lower, ["panier", "cart"])) {
      const items = CartModel.items || [];
      if (!items.length) {
        return this.reply(
          "Ton panier est vide pour le moment.\n\nPour ajouter une recharge : Accueil > choisis ton jeu > choisis le pack > Ajouter au panier.\nPour un compte : Boutique > choisis un compte > Réserver 15 minutes.",
          {
            intent: "cart",
            suggestions: [
              "Voir les prix",
              "Comptes disponibles",
              "Mon solde",
              "Comment acheter ?",
            ],
          },
        );
      }
      const lines = items
        .slice(0, 5)
        .map(
          (item) =>
            `• ${item.productName} — ${this.money(item.price * item.quantity)}${item.quantity > 1 ? ` (x${item.quantity})` : ""}`,
        )
        .join("\n");
      const hasAccounts = items.some((item) => item.kind === "account");
      return this.reply(
        `Ton panier contient ${CartModel.count} article(s) pour un total de ${this.money(CartModel.total)} :\n${lines}\n\n${hasAccounts ? "Finalise le paiement Mobile Money depuis le checkout. Pense aux 15 minutes de réservation." : "Vérifie ton UID puis valide la commande avec ton solde."}`,
        {
          intent: "cart",
          suggestions: [
            "Mon solde",
            "Comment payer ?",
            "Suivre ma commande",
            "Voir les prix",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "combien de temps",
        "delai",
        "delais",
        "livraison",
        "livre",
        "instant",
        "instantane",
        "rapide",
        "quand vais je recevoir",
        "quand est ce que je recois",
        "dure",
      ])
    ) {
      return this.reply(
        "Les recharges de diamants/UC sont traitées après validation de ta commande : tu peux suivre leur statut dans Historique.\n\nPour un compte de jeu, les accès sont disponibles dès que l'admin a vérifié ton paiement (souvent quelques minutes). Tu recevras une notification.\n\nPense à finaliser avant la fin des 15 minutes de réservation.",
        {
          intent: "delivery",
          suggestions: [
            "Suivre ma commande",
            "Comment payer ?",
            "Comptes disponibles",
            "Contacter le support",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "reserver",
        "reservation",
        "15 minutes",
        "15 min",
        "compte reserve",
        "expire",
      ])
    ) {
      return this.reply(
        "Quand tu réserves un compte, il est bloqué pendant 15 minutes rien que pour toi.\n\n1. Boutique > choisis le compte\n2. Clique sur Réserver 15 minutes\n3. Va dans le panier puis le checkout\n4. Transfère le montant exact et déclare la référence SMS\n\nSi le temps expire avant le paiement, le compte repart automatiquement en vente.",
        {
          intent: "reservation",
          suggestions: [
            "Comptes disponibles",
            "Comment payer ?",
            "Suivre ma commande",
            "Voir les prix",
          ],
        },
      );
    }

    if (
      /\bcommandes?\b/.test(lower) ||
      this.has(lower, [
        "historique",
        "suivi",
        "suivre",
        "statut",
        "en attente",
        "transaction",
        "mes achats",
      ])
    ) {
      return this.orderAnswer();
    }

    if (
      this.has(lower, [
        "payer",
        "paiement",
        "paye",
        "mobile money",
        "mvola",
        "orange money",
        "airtel money",
        "transfert",
        "reference sms",
        "code sms",
        "comment je paie",
        "comment payer",
      ]) ||
      /\b(yas|telma|airtel|orange)\b/.test(lower)
    ) {
      return this.paymentAnswer(lower);
    }

    if (
      this.has(lower, [
        "securise",
        "securite",
        "confiance",
        "fiable",
        "garantie",
        "protection",
        "verifie",
        "verification",
        "peur",
        "peut on me voler",
      ])
    ) {
      return this.securityAnswer();
    }

    if (
      this.has(lower, [
        "depot",
        "deposer",
        "recharger mon solde",
        "ajouter de l argent",
        "crediter",
        "recharge solde",
        "mettre de l argent",
      ])
    ) {
      return this.depositAnswer();
    }

    if (
      this.has(lower, [
        "solde",
        "balance",
        "portefeuille",
        "wallet",
        "mon argent",
        "combien j ai",
        "mes diamants",
        "diamants bonus",
        "vola",
      ])
    ) {
      return this.balanceAnswer();
    }

    if (
      game &&
      (detected ||
        /\bar\b/.test(lower) ||
        this.has(lower, [
          "prix",
          "combien",
          "tarif",
          "cout",
          "coute",
          "cher",
          "pack",
          "diamant",
          "diamants",
          "recharger",
          "recharge",
          "acheter",
          "top up",
          "topup",
          "budget",
          "ariary",
          "vidiny",
        ]) ||
        /\buc\b/.test(lower))
    ) {
      return this.gameAnswer(gameId, lower);
    }

    if (
      this.has(lower, [
        "prix",
        "combien",
        "tarif",
        "cout",
        "coute",
        "cher",
        "budget",
        "vidiny",
      ])
    ) {
      return this.pricesAnswer();
    }

    if (
      this.has(lower, [
        "acheter",
        "recharger",
        "recharge",
        "top up",
        "topup",
        "commander",
        "diamant",
        "diamants",
        "credit",
        "credits",
        "mividy",
      ]) ||
      /\buc\b/.test(lower)
    ) {
      if (gameId) return this.gameAnswer(gameId, lower);
      return this.reply(
        "Avec plaisir ! Pour quel jeu veux-tu recharger ?\n• Free Fire (diamants)\n• PUBG Mobile (UC)\n• Mobile Legends (diamants)\n\nDis-moi le jeu et le montant, par exemple « 100 diamants Free Fire » ou « 325 UC PUBG ».",
        {
          intent: "buy",
          awaiting: "buy_game",
          suggestions: [
            "Prix Free Fire",
            "Prix PUBG",
            "Prix Mobile Legends",
            "Voir mon panier",
          ],
        },
      );
    }

    if (
      this.has(lower, [
        "quels jeux",
        "jeux disponibles",
        "liste des jeux",
        "quels sont les jeux",
        "supportes",
      ]) ||
      lower === "jeux" ||
      lower === "jeu"
    ) {
      return this.gamesAnswer();
    }

    if (
      /^(oui|ouais|ok|d accord|vas y|allez|eny|non|nope|pas vraiment|bof|tsia)\b/.test(
        lower,
      )
    ) {
      if (
        previousAwaiting === "buy_game" &&
        /^(oui|ouais|ok|d accord|vas y|allez|eny)/.test(lower)
      ) {
        return this.reply(
          "Parfait ! Dis-moi le jeu : Free Fire, PUBG Mobile ou Mobile Legends, et le montant souhaité.",
          {
            intent: "buy",
            awaiting: "buy_game",
            suggestions: [
              "Prix Free Fire",
              "Prix PUBG",
              "Prix Mobile Legends",
              "Voir mon panier",
            ],
          },
        );
      }
      if (/^(non|nope|pas vraiment|bof|tsia)/.test(lower)) {
        return this.reply(
          "Pas de souci. Je reste disponible si tu as besoin d'aide pour un jeu, un compte, un paiement ou une commande.",
          { intent: "no" },
        );
      }
      return this.reply(
        "D'accord. Dis-moi ton jeu et le montant, ou choisis une suggestion ci-dessous.",
        { intent: "yes" },
      );
    }

    if (
      this.has(lower, [
        "quelle heure",
        "heure est il",
        "quelle date",
        "quel jour sommes",
        "on est quel jour",
      ])
    ) {
      const now = new Date();
      const heure = now.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const date = now.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      return this.reply(`Il est ${heure} et nous sommes le ${date}.`, {
        intent: "datetime",
        suggestions: [
          "Prix Free Fire",
          "Comment payer ?",
          "Suivre ma commande",
          "Contacter le support",
        ],
      });
    }

    const snippet = raw.length > 90 ? raw.slice(0, 87) + "..." : raw;
    return this.reply(
      `Je veux être sûr de bien te répondre sur « ${snippet} ».\n\nJe gère surtout : les recharges de diamants/UC, l'achat et la vente de comptes, les paiements Mobile Money, le suivi des commandes et la sécurité.\n\nReformule ta question ou choisis une option ci-dessous.`,
      { intent: "fallback" },
    );
  }

  static norm(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  static has(lower, words) {
    return words.some((word) => lower.includes(word));
  }

  static pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  static money(value) {
    return Number(value || 0).toLocaleString("fr-FR") + " Ar";
  }

  static firstName() {
    try {
      const user =
        typeof AuthModel !== "undefined" ? AuthModel.currentUser : null;
      const name = String((user && user.name) || "").trim();
      return name.split(" ")[0] || "";
    } catch (e) {
      return "";
    }
  }

  static detectGame(lower) {
    if (/(free\s*fire|\bfreefire\b|\bff\b)/.test(lower)) return "freefire";
    if (/(\bpubg\b|unknown battle|\buc\b)/.test(lower)) return "pubg";
    if (/(mobile\s*legends?|\bmlbb\b|\bml\b|bang\s*bang)/.test(lower))
      return "mlbb";
    return null;
  }

  static gameData(gameId) {
    if (typeof GameModel === "undefined" || !Array.isArray(GameModel.games))
      return null;
    return GameModel.games.find((game) => game.id === gameId) || null;
  }

  static gameName(gameId) {
    const game = this.gameData(gameId);
    return game ? game.name : String(gameId || "");
  }

  static priceList(gameId) {
    const game = this.gameData(gameId);
    if (!game) return "";
    return game.products
      .map((product) => `• ${product.amount} : ${this.money(product.price)}`)
      .join("\n");
  }

  static extractAmount(lower) {
    const match = String(lower || "").match(/(\d[\d\s.]*)/);
    if (!match) return null;
    const value = Number(match[1].replace(/[^\d]/g, ""));
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  static amountValue(amount) {
    const match = String(amount || "").match(/(\d[\d\s.]*)/);
    return match ? Number(match[1].replace(/[^\d]/g, "")) : 0;
  }

  static onlineAccounts() {
    try {
      return typeof AccountStoreModel !== "undefined"
        ? AccountStoreModel.online()
        : [];
    } catch (e) {
      return [];
    }
  }

  static accountsForGame(gameId) {
    const accounts = this.onlineAccounts();
    if (!gameId) return accounts;
    const name = this.gameName(gameId).toLowerCase();
    return accounts.filter((account) => {
      const type = String(account.game_type || "").toLowerCase();
      if (type.includes(name)) return true;
      if (gameId === "freefire") return type.includes("free");
      if (gameId === "pubg") return type.includes("pubg");
      if (gameId === "mlbb") return type.includes("legend");
      return false;
    });
  }

  static userTransactions() {
    try {
      if (
        typeof TransactionStoreModel === "undefined" ||
        typeof AuthModel === "undefined" ||
        !AuthModel.currentUser
      )
        return [];
      return TransactionStoreModel.forBuyer(AuthModel.currentUser.id);
    } catch (e) {
      return [];
    }
  }

  static gameAnswer(gameId, lower) {
    const game = this.gameData(gameId);
    if (!game) {
      return this.reply(
        "Je ne trouve pas ce jeu dans la boutique. Les jeux disponibles sont Free Fire, PUBG Mobile et Mobile Legends.",
      );
    }
    const uid = UserModel.getGameId(gameId);
    const uidText = uid
      ? `Ton UID ${game.name} est déjà enregistré : ${uid}.`
      : `Tu n'as pas encore enregistré ton UID ${game.name}. Va dans Profil > Mes identifiants.`;
    const amount = this.extractAmount(lower);
    const isBudget =
      /\bar\b/.test(lower) || this.has(lower, ["ariary", "budget", "j ai"]);
    if (amount && isBudget) {
      const affordable = game.products.filter(
        (product) => product.price <= amount,
      );
      if (affordable.length) {
        const best = affordable[affordable.length - 1];
        return this.reply(
          `Avec ${this.money(amount)}, le meilleur pack ${game.name} est ${best.amount} à ${this.money(best.price)}.\n\n${uidText}\n\nAjoute-le au panier depuis Accueil > ${game.name}, puis valide avec ton solde.`,
          {
            intent: "game_budget",
            game: gameId,
            suggestions: [
              `Acheter ${best.amount}`,
              "Comment payer ?",
              "Mon solde",
              "Mon panier",
            ],
          },
        );
      }
      const cheapest = game.products.reduce(
        (min, product) => (product.price < min.price ? product : min),
        game.products[0],
      );
      return this.reply(
        `Le pack ${game.name} le moins cher est ${cheapest.amount} à ${this.money(cheapest.price)}. Ton budget de ${this.money(amount)} est un peu juste.\n\nTu peux ajouter du solde depuis Profil > Dépôt.`,
        {
          intent: "game_budget",
          game: gameId,
          suggestions: [
            "Mon solde",
            "Voir les prix",
            "Comment payer ?",
            "Contacter le support",
          ],
        },
      );
    }
    if (amount) {
      const product = game.products.find(
        (item) => this.amountValue(item.amount) === amount,
      );
      if (product) {
        return this.reply(
          `${product.amount} sur ${game.name} coûte ${this.money(product.price)}.\n\n${uidText}\n\nPour commander : Accueil > ${game.name} > ${product.amount} > Ajouter au panier > vérifie ton UID > Valide avec ton solde.`,
          {
            intent: "game_price",
            game: gameId,
            suggestions: [
              `Acheter ${product.amount}`,
              "Comment payer ?",
              "Mon panier",
              "Mon UID",
            ],
          },
        );
      }
    }
    return this.reply(
      `Voici les packs ${game.name} :\n${this.priceList(gameId)}\n\n${uidText}\n\nComment acheter : Accueil > ${game.name} > choisis ton pack > Ajouter au panier > vérifie ton UID > Valide avec ton solde.`,
      {
        intent: "game",
        game: gameId,
        suggestions: [
          `Prix ${game.name}`,
          "Comment payer ?",
          "Mon UID",
          "Mon panier",
        ],
      },
    );
  }

  static accountAnswer(gameId, lower) {
    const accounts = this.accountsForGame(gameId);
    const label = gameId ? ` ${this.gameName(gameId)}` : "";
    if (!accounts.length) {
      return this.reply(
        `Il n'y a pas de compte${label} disponible en ce moment.\n\nReviens plus tard ou regarde les autres jeux dans Boutique. Tu peux aussi vendre ton propre compte depuis Profil > Vendre un compte.`,
        {
          intent: "accounts",
          suggestions: [
            "Voir les prix",
            "Vendre un compte",
            "Comment payer ?",
            "Contacter le support",
          ],
        },
      );
    }
    const sorted = [...accounts].sort(
      (a, b) => Number(a.price_ar) - Number(b.price_ar),
    );
    const min = sorted[0].price_ar;
    const max = sorted[sorted.length - 1].price_ar;
    const examples = sorted
      .slice(0, 3)
      .map((account) => `• ${account.title} — ${this.money(account.price_ar)}`)
      .join("\n");
    return this.reply(
      `Comptes${label} disponibles : ${accounts.length}\nPrix : de ${this.money(min)} à ${this.money(max)}\n\n${examples}\n\nPour acheter : Boutique > choisis le compte > Réserver 15 minutes > transfère le montant exact par Mobile Money > déclare la référence SMS dans le checkout. L'admin vérifie puis libère les identifiants dans ton historique.`,
      {
        intent: "accounts",
        suggestions: [
          "Comment réserver ?",
          "Comment payer ?",
          "Vendre un compte",
          "Suivre ma commande",
        ],
      },
    );
  }

  static orderAnswer() {
    if (typeof AuthModel !== "undefined" && !AuthModel.currentUser) {
      return this.reply(
        "Connecte-toi d'abord pour que je puisse retrouver tes commandes. Ensuite, va dans l'onglet Historique pour voir les recharges et les transactions.",
        {
          intent: "orders",
          suggestions: [
            "Se connecter",
            "Voir les prix",
            "Comment payer ?",
            "Contacter le support",
          ],
        },
      );
    }
    const orders =
      typeof OrderStoreModel !== "undefined"
        ? OrderStoreModel.orders || []
        : [];
    const transactions = this.userTransactions();
    const pendingOrders = orders.filter((order) => order.status === "pending");
    const pendingTransactions = transactions.filter(
      (transaction) => transaction.status === "en_attente",
    );
    const lines = [];
    if (pendingOrders.length)
      lines.push(
        `• ${pendingOrders.length} recharge(s) de diamants/UC en cours`,
      );
    if (pendingTransactions.length)
      lines.push(
        `• ${pendingTransactions.length} achat(s) de compte en vérification`,
      );
    const lastOrder = orders[0];
    if (lastOrder) {
      lines.push(
        `Dernière recharge : ${lastOrder.productName} — ${this.money(lastOrder.total)} (${lastOrder.status === "pending" ? "en cours" : "traitée"})`,
      );
    }
    const lastTransaction = transactions[0];
    if (lastTransaction) {
      const labels = {
        en_attente: "en vérification",
        valide: "validée",
        rejete: "rejetée",
      };
      lines.push(
        `Dernier compte : ${lastTransaction.account_title || "compte"} — ${this.money(lastTransaction.price_ar)} (${labels[lastTransaction.status] || lastTransaction.status})`,
      );
    }
    if (!lines.length) {
      return this.reply(
        "Tu n'as aucune commande enregistrée pour le moment.\n\nQuand tu achètes une recharge ou un compte, tu retrouveras le statut et les détails dans l'onglet Historique.",
        {
          intent: "orders",
          suggestions: [
            "Voir les prix",
            "Comptes disponibles",
            "Comment acheter ?",
            "Contacter le support",
          ],
        },
      );
    }
    return this.reply(
      `Voici ton suivi :\n${lines.join("\n")}\n\nOuvre l'onglet Historique pour voir les détails et les identifiants d'un compte validé.`,
      {
        intent: "orders",
        suggestions: [
          "Comment payer ?",
          "Voir les prix",
          "Contacter le support",
          "Comptes disponibles",
        ],
      },
    );
  }

  static paymentAnswer(lower) {
    const operators =
      typeof PAYMENT_OPERATORS !== "undefined" ? PAYMENT_OPERATORS : {};
    const lines = Object.values(operators)
      .map(
        (operator) =>
          `• ${operator.label} : ${operator.number} (${operator.holder})`,
      )
      .join("\n");
    if (this.has(lower, ["compte", "comptes"])) {
      return this.reply(
        `Pour acheter un compte de jeu, le paiement se fait par Mobile Money :\n${lines}\n\n1. Réserve le compte (15 minutes)\n2. Transfère le montant exact à un opérateur\n3. Note le code de référence reçu par SMS\n4. Dans le checkout, déclare l'opérateur, ton numéro, la référence et la capture du ticket\n\nL'admin vérifie le paiement puis libère les identifiants dans ton historique.`,
        {
          intent: "payment",
          suggestions: [
            "Comptes disponibles",
            "Comment réserver ?",
            "Suivre ma commande",
            "Sécurité",
          ],
        },
      );
    }
    return this.reply(
      `Il y a deux façons de payer sur MickaStore :\n\n1. Recharge de diamants/UC : tu paies avec ton solde MickaStore. Va dans Profil > Dépôt pour créditer ton compte.\n\n2. Achat d'un compte de jeu : transfert Mobile Money vers :\n${lines}\n\nEnsuite, déclare la référence SMS et la capture du ticket dans le checkout. L'admin valide et libère les accès dans ton historique.`,
      {
        intent: "payment",
        suggestions: [
          "Mon solde",
          "Comptes disponibles",
          "Comment réserver ?",
          "Sécurité",
        ],
      },
    );
  }

  static securityAnswer() {
    const phone =
      typeof ADMIN_SMS_PHONE !== "undefined"
        ? ADMIN_SMS_PHONE
        : "034 80 970 30";
    return this.reply(
      `MickaStore fonctionne avec une validation manuelle : l'admin teste chaque compte avant publication, vérifie le paiement et ne libère les identifiants qu'après validation.\n\nNe partage jamais ton mot de passe, ton code SMS ou tes identifiants en dehors du checkout. Si un vendeur te demande de payer en dehors de la plateforme, refuse et contacte le support au ${phone}.`,
      {
        intent: "security",
        suggestions: [
          "Comment payer ?",
          "Comptes disponibles",
          "Contacter le support",
          "Vendre un compte",
        ],
      },
    );
  }

  static balanceAnswer() {
    return this.reply(
      `Ton solde MickaStore : ${this.money(UserModel.balanceAr)}.\nDiamants bonus : ${UserModel.diamonds}.\n\nPour ajouter du solde : Profil > Dépôt. Pour utiliser ton solde : valide une recharge de diamants/UC depuis le panier.`,
      {
        intent: "balance",
        suggestions: [
          "Déposer de l'argent",
          "Voir les prix",
          "Mon panier",
          "Suivre ma commande",
        ],
      },
    );
  }

  static depositAnswer() {
    return this.reply(
      `Pour déposer de l'argent : va dans Profil > Dépôt, saisis le montant en Ariary et valide. Le solde est ajouté à ton compte MickaStore.\n\nTon solde actuel : ${this.money(UserModel.balanceAr)}.`,
      {
        intent: "deposit",
        suggestions: [
          "Mon solde",
          "Voir les prix",
          "Mon panier",
          "Comment payer ?",
        ],
      },
    );
  }

  static pricesAnswer() {
    const games =
      typeof GameModel !== "undefined" && Array.isArray(GameModel.games)
        ? GameModel.games
        : [];
    const gameLines = games
      .map((game) => {
        const cheapest = game.products.reduce(
          (min, product) => (product.price < min.price ? product : min),
          game.products[0],
        );
        return `• ${game.name} : dès ${this.money(cheapest.price)} (${cheapest.amount})`;
      })
      .join("\n");
    const accounts = this.onlineAccounts();
    const accountLine = accounts.length
      ? `• Comptes de jeux : ${accounts.length} disponible(s), dès ${this.money(Math.min(...accounts.map((account) => Number(account.price_ar))))}`
      : "• Comptes de jeux : aucun disponible pour le moment";
    return this.reply(
      `Voici les prix de départ :\n${gameLines}\n${accountLine}\n\nDis-moi le jeu et le montant souhaité pour avoir le détail des packs.`,
      {
        intent: "prices",
        suggestions: [
          "Prix Free Fire",
          "Prix PUBG",
          "Prix Mobile Legends",
          "Comptes disponibles",
        ],
      },
    );
  }

  static gamesAnswer() {
    const games =
      typeof GameModel !== "undefined" && Array.isArray(GameModel.games)
        ? GameModel.games
        : [];
    const lines = games
      .map((game) => {
        const cheapest = game.products.reduce(
          (min, product) => (product.price < min.price ? product : min),
          game.products[0],
        );
        return `• ${game.name} — ${game.currency} — dès ${this.money(cheapest.price)}`;
      })
      .join("\n");
    return this.reply(
      `Jeux disponibles sur MickaStore :\n${lines}\n\nDis-moi lequel t'intéresse et je te donne les packs et les étapes d'achat.`,
      {
        intent: "games",
        suggestions: [
          "Prix Free Fire",
          "Prix PUBG",
          "Prix Mobile Legends",
          "Comptes disponibles",
        ],
      },
    );
  }

  static reply(text, options = {}) {
    const state = this.state;
    if (options.intent) state.lastIntent = options.intent;
    if (options.game) state.lastGame = options.game;
    if (options.awaiting !== undefined) state.awaiting = options.awaiting;
    return {
      text,
      suggestions:
        Array.isArray(options.suggestions) && options.suggestions.length
          ? options.suggestions
          : this.defaultSuggestions(),
    };
  }

  static defaultSuggestions() {
    return [
      "Voir les prix",
      "Comment payer ?",
      "Suivre ma commande",
      "Vendre un compte",
    ];
  }

  static renderSuggestions(list) {
    const container = document.getElementById("ai-suggestions");
    if (!container) return;
    const labels =
      Array.isArray(list) && list.length ? list : this.defaultSuggestions();
    container.innerHTML = labels
      .map(
        (label) =>
          `<button type="button" data-ai-suggestion="${AIView.escape(label)}" class="shrink-0 px-3 py-1.5 rounded-full border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[11px] font-semibold text-instagram-textSecondary dark:text-neutral-300 hover:border-instagram-blue hover:text-instagram-blue transition-colors">${AIView.escape(label)}</button>`,
      )
      .join("");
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
      el.parentElement
        ?.querySelector("input")
        ?.classList.remove("input-invalid");
    };

    document.querySelectorAll("#auth-gate input").forEach((input) => {
      input.addEventListener("input", () => {
        hideAuthError();
        input.classList.remove("input-invalid");
        clearFieldError(input.parentElement?.querySelector("p[id$='-error']"));
      });
    });

    const bindPasswordToggle = (inputId, buttonId) => {
      const input = document.getElementById(inputId);
      const button = document.getElementById(buttonId);
      if (!input || !button) return;
      button.addEventListener("click", () => {
        const reveal = input.type === "password";
        input.type = reveal ? "text" : "password";
        button.setAttribute("aria-pressed", reveal ? "true" : "false");
        button.setAttribute(
          "aria-label",
          reveal ? "Masquer le mot de passe" : "Afficher le mot de passe",
        );
        button.innerHTML = `<i data-lucide="${reveal ? "eye-off" : "eye"}" class="w-4 h-4"></i>`;
        try {
          lucide.createIcons();
        } catch (e) {}
      });
    };
    bindPasswordToggle("login-password", "toggle-login-password");
    bindPasswordToggle("register-password", "toggle-register-password");

    const setAuthButtonLoading = (button, loading) => {
      if (!button) return;
      const spinner = button.querySelector("[data-auth-spinner]");
      const label = button.querySelector("[data-auth-label]");
      button.disabled = loading;
      button.setAttribute("aria-busy", loading ? "true" : "false");
      spinner?.classList.toggle("hidden", !loading);
      if (!label) return;
      if (loading) {
        label.dataset.idleLabel = label.textContent;
        label.textContent = label.dataset.loadingLabel || "Chargement…";
      } else if (label.dataset.idleLabel) {
        label.textContent = label.dataset.idleLabel;
      }
    };

    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        hideAuthError();
        document.querySelectorAll(".auth-tab").forEach((t) => {
          t.classList.remove(
            "active",
            "bg-white",
            "dark:bg-neutral-950",
            "text-instagram-text",
            "dark:text-neutral-100",
            "shadow-sm",
          );
          t.classList.add(
            "text-instagram-textSecondary",
            "dark:text-neutral-400",
          );
        });
        tab.classList.add(
          "active",
          "bg-white",
          "dark:bg-neutral-950",
          "text-instagram-text",
          "dark:text-neutral-100",
          "shadow-sm",
        );
        tab.classList.remove(
          "text-instagram-textSecondary",
          "dark:text-neutral-400",
        );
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
      t.classList.add(
        "bg-white",
        "dark:bg-neutral-950",
        "text-instagram-text",
        "dark:text-neutral-100",
        "shadow-sm",
      );
      t.classList.remove(
        "text-instagram-textSecondary",
        "dark:text-neutral-400",
      );
    });
    document.querySelectorAll(".auth-tab:not(.active)").forEach((t) => {
      t.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
    });

    document.getElementById("btn-login")?.addEventListener("click", async () => {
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
      const loginButton = document.getElementById("btn-login");
      setAuthButtonLoading(loginButton, true);
      try {
        await AuthModel.login({ email, password });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        await UserModel.hydrateBackendPlayerProfiles();
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Connexion réussie");
      } catch (e) {
        const message =
          e.message || "Connexion impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("incorrect")) {
          if (AuthModel.isBackendEnabled()) {
            setFieldError(passErr, "Email ou mot de passe incorrect.");
          } else {
            const userExists = AuthModel.users.some(
              (u) => u.email === email.toLowerCase(),
            );
            if (userExists) {
              setFieldError(passErr, "Mot de passe incorrect.");
            } else {
              setFieldError(emailErr, "Aucun compte ne correspond à cet email.");
            }
          }
        } else {
          showAuthError(message);
        }
      } finally {
        setAuthButtonLoading(loginButton, false);
      }
    });

    document.getElementById("btn-register")?.addEventListener("click", async () => {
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
      const registerButton = document.getElementById("btn-register");
      setAuthButtonLoading(registerButton, true);
      try {
        await AuthModel.register({ name, email, password, provider: "local" });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        await UserModel.hydrateBackendPlayerProfiles();
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Compte créé avec succès");
      } catch (e) {
        const message =
          e.message || "Inscription impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("déjà utilisé")) {
          setFieldError(emailErr, message);
        } else {
          showAuthError(message);
        }
      } finally {
        setAuthButtonLoading(registerButton, false);
      }
    });

    document
      .getElementById("btn-google-login")
      ?.addEventListener("click", async () => {
        hideAuthError();
        try {
          const user = await AuthModel.loginWithGoogle();
          if (user) {
            hideAuthError();
            document.getElementById("auth-gate")?.classList.add("hidden");
            document.body.style.overflow = "";
            UserModel.applyUser(user);
            await UserModel.hydrateBackendPlayerProfiles();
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
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (!saved && prefersDark)) {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }

    btn?.addEventListener("click", () => {
      html.classList.toggle("dark");
      localStorage.setItem(
        "theme",
        html.classList.contains("dark") ? "dark" : "light",
      );
      try {
        lucide.createIcons();
      } catch (e) {}
    });

    if (window.matchMedia) {
      try {
        window
          .matchMedia("(prefers-color-scheme: dark)")
          .addEventListener("change", (e) => {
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
