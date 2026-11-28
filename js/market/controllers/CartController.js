// @ts-nocheck

export class CartController {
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
      const backendCheckout = Boolean(
        typeof MickaBackend !== "undefined" &&
          typeof MickaBackend.isConfigured === "function" &&
          MickaBackend.isConfigured() &&
          typeof window !== "undefined" &&
          window.MICKASTORE_CONFIG &&
          window.MICKASTORE_CONFIG.requireBackend === true,
      );
      if (backendCheckout) {
        if (UserModel.balanceAr < total) {
          ToastView.show(
            "Solde insuffisant. Contactez l'administrateur pour recharger votre portefeuille.",
          );
          return;
        }
        try {
          for (const item of CartModel.items) {
            await MickaBackend.rpc("purchase_topup", {
              p_product_id: item.productId,
              p_quantity: item.quantity,
              p_uid: item.uid,
            });
          }
          await UserModel.hydrateBackendBalance();
          await OrderStoreModel.hydrateBackendOrders();
        } catch (error) {
          console.warn("Commande Supabase impossible", error);
          ToastView.show(
            "Commande impossible : vérifiez votre solde et vos produits.",
          );
          return;
        }
        HeaderView.render();
        ToastView.show("Commande validée");
        CartModel.clear();
        CartView.render();
        this.close();
        NavigationController.navigate("historique");
        HistoriqueView.render("all");
        HeaderView.updateHistoryBadge();
        return;
      }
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

globalThis.CartController = CartController;
