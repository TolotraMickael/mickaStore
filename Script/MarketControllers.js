// @ts-nocheck

class MarketNotifications {
  static paymentSubmitted(transaction, account) {
    NotificationStoreModel.add(
      ADMIN_USER_ID,
      "payment_pending",
      "Nouvelle transaction en attente",
      `Compte ${account.game_type} #${account.id.slice(-4)} — ${formatAr(transaction.price_ar)} — Réf : ${transaction.sms_reference}.`,
      { transaction_id: transaction.id, account_id: account.id }
    );
    SmsStoreModel.send(
      ADMIN_SMS_PHONE,
      `MickaStore : Nouvelle transaction en attente pour le compte ${account.game_type} #${account.id.slice(-4)}. Réf : ${transaction.sms_reference}.`,
      "admin_transaction",
      transaction.id
    );
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_pending",
      "Paiement en cours de vérification",
      `Votre déclaration pour « ${account.title} » a bien été reçue. Référence : ${transaction.sms_reference}.`,
      { transaction_id: transaction.id }
    );
  }

  static paymentValidated(transaction, account) {
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_validated",
      "Accès disponibles !",
      `Paiement validé pour « ${account.title} ». Vos identifiants secrets sont disponibles dans l'historique.`,
      { transaction_id: transaction.id, account_id: account.id }
    );
    if (account.vender_id) {
      NotificationStoreModel.add(
        account.vender_id,
        "account_sold",
        "Votre compte a été vendu",
        `« ${account.title} » a été vendu. Votre transfert Mobile Money de ${formatAr(transaction.price_ar)} est en cours d'envoi.`,
        { transaction_id: transaction.id, account_id: account.id }
      );
      if (account.seller_phone) {
        SmsStoreModel.send(
          account.seller_phone,
          `MickaStore : Votre compte a été validé et vendu. Votre transfert Mobile Money de ${formatAr(transaction.price_ar)} est en cours d'envoi.`,
          "seller_sale",
          transaction.id
        );
      }
    }
  }

  static paymentRejected(transaction, account, reason) {
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_rejected",
      "Paiement rejeté",
      `Votre paiement pour « ${account.title} » a été rejeté${reason ? " : " + reason : ""}. Contactez le support.`,
      { transaction_id: transaction.id }
    );
    SmsStoreModel.send(
      transaction.buyer_phone || "acheteur",
      `MickaStore : Référence de paiement invalide. Votre commande a été rejetée. Contactez le support.`,
      "buyer_rejection",
      transaction.id
    );
  }

  static accountPublished(account) {
    if (!account.vender_id) return;
    NotificationStoreModel.add(
      account.vender_id,
      "account_published",
      "Annonce en ligne",
      `« ${account.title} » est maintenant visible dans la boutique.`,
      { account_id: account.id }
    );
  }
}

class AccountsController {
  static sellImages = [];

  static init() {
    const search = document.getElementById("accounts-search");
    search?.addEventListener("input", () => AccountsView.render());

    const grid = document.getElementById("accounts-grid");
    grid?.addEventListener("click", (e) => {
      const card = e.target.closest(".account-card");
      if (card) AccountsView.openDetail(card.dataset.accountId);
    });

    document.getElementById("btn-open-sell")?.addEventListener("click", () => this.openSell());
    document.getElementById("btn-open-sell-empty")?.addEventListener("click", () => this.openSell());
    document.getElementById("btn-close-sell")?.addEventListener("click", () => this.closeSell());
    document.getElementById("sell-modal-overlay")?.addEventListener("click", () => this.closeSell());

    const sellerList = document.getElementById("seller-accounts-list");
    document.getElementById("btn-toggle-seller-list")?.addEventListener("click", () => {
      if (!AuthModel.currentUser) {
        ToastView.show("Connectez-vous pour voir vos annonces");
        return;
      }
      const wrapper = document.getElementById("seller-panel");
      if (!wrapper) return;
      const isHidden = wrapper.classList.contains("hidden");
      wrapper.classList.toggle("hidden");
      if (isHidden) {
        AccountsView.renderSellerList();
        wrapper.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    document.getElementById("sell-images-input")?.addEventListener("change", (e) => {
      this.handleSellImages(e.target.files);
      e.target.value = "";
    });

    document.getElementById("sell-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.submitSell();
    });

    document.getElementById("sell-form")?.addEventListener("input", (e) => {
      const field = e.target;
      if (!field || !field.id) return;
      field.classList.remove("input-invalid");
      const error = document.getElementById(field.id + "-error");
      if (error) {
        error.textContent = "";
        error.classList.add("hidden");
      }
      const formError = document.getElementById("sell-error");
      formError?.classList.add("hidden");
      formError?.classList.remove("flex");
    });

    const modal = document.getElementById("account-modal");
    document.getElementById("account-modal-overlay")?.addEventListener("click", () => AccountsView.closeDetail());
    document.getElementById("btn-close-account")?.addEventListener("click", () => AccountsView.closeDetail());
    modal?.addEventListener("click", (e) => {
      const thumb = e.target.closest(".account-thumb");
      if (thumb) {
        const main = document.getElementById("account-modal-main-image");
        if (main) main.src = thumb.dataset.accountImage;
        modal.querySelectorAll(".account-thumb").forEach((t) => t.classList.remove("border-instagram-blue"));
        thumb.classList.add("border-instagram-blue");
        return;
      }
      const reserve = e.target.closest("#btn-reserve-account");
      if (reserve) this.reserve(modal.dataset.accountId);
    });

    document.getElementById("btn-notification-toggle")?.addEventListener("click", () => NotificationController.open());
    document.getElementById("btn-close-notifications")?.addEventListener("click", () => NotificationController.close());
    document.getElementById("notifications-overlay")?.addEventListener("click", () => NotificationController.close());
    document.getElementById("btn-mark-notifications-read")?.addEventListener("click", () => {
      if (!AuthModel.currentUser) return;
      NotificationStoreModel.markAllRead(AuthModel.currentUser.id);
      AccountsView.renderNotifications();
      AccountsView.updateNotificationBadge();
      ToastView.show("Notifications marquées comme lues");
    });
  }

  static openSell() {
    if (!AuthModel.currentUser) {
      ToastView.show("Connectez-vous pour vendre un compte");
      ModalAnimation.open(document.getElementById("auth-gate"));
      document.body.style.overflow = "hidden";
      return;
    }
    SellView.reset(this.sellImages);
    ModalAnimation.open(document.getElementById("sell-modal"));
    document.body.style.overflow = "hidden";
    try { lucide.createIcons(); } catch (e) {}
  }

  static closeSell() {
    document.getElementById("sell-modal")?.classList.add("hidden");
    document.body.style.overflow = "";
  }

  static async handleSellImages(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    const remaining = 50 - this.sellImages.length;
    if (remaining <= 0) {
      ToastView.show("Limite de 50 images atteinte");
      return;
    }
    const selected = files.slice(0, remaining);
    if (files.length > remaining) ToastView.show("Seules les " + remaining + " premières images ont été ajoutées");
    for (const file of selected) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const dataUrl = await ImageUtil.compress(file, 1000, 0.65);
        this.sellImages.push(dataUrl);
      } catch (e) {
        console.warn("Image error", e);
      }
      SellView.previewImages(this.sellImages);
    }
  }

  static submitSell() {
    const errorEl = document.getElementById("sell-error");
    const showError = (msg) => {
      if (!errorEl) {
        ToastView.show(msg);
        return;
      }
      errorEl.textContent = msg;
      errorEl.classList.remove("hidden");
      errorEl.classList.add("flex");
    };
    errorEl?.classList.add("hidden");
    errorEl?.classList.remove("flex");
    document.querySelectorAll("#sell-form .input-invalid").forEach((el) => el.classList.remove("input-invalid"));
    document.querySelectorAll("#sell-form .sell-field-error").forEach((el) => {
      el.textContent = "";
      el.classList.add("hidden");
    });

    const data = {
      game_type: document.getElementById("sell-game-type").value,
      title: document.getElementById("sell-title").value.trim(),
      description: document.getElementById("sell-description").value.trim(),
      price_ar: Number(document.getElementById("sell-price").value),
      seller_phone: document.getElementById("sell-phone").value.trim(),
      login_method: document.getElementById("sell-login-method").value,
      account_email: document.getElementById("sell-account-email").value.trim(),
      account_password: document.getElementById("sell-account-password").value,
      recovery_email: document.getElementById("sell-recovery-email").value.trim(),
      backup_email: document.getElementById("sell-backup-email").value.trim(),
      images_proof: [...this.sellImages],
    };

    let firstInvalid = null;
    const fieldError = (fieldId, message) => {
      const field = document.getElementById(fieldId);
      const error = document.getElementById(fieldId + "-error");
      if (field) field.classList.add("input-invalid");
      if (error) {
        error.textContent = message;
        error.classList.remove("hidden");
      }
      if (!firstInvalid && field) firstInvalid = field;
    };

    if (!data.title || data.title.length < 4) fieldError("sell-title", "Le titre est obligatoire (4 caractères minimum).");
    if (!data.description || data.description.length < 20) fieldError("sell-description", "La description est obligatoire (20 caractères minimum).");
    if (!data.price_ar || data.price_ar < 1000) fieldError("sell-price", "Indiquez un prix valide (minimum 1 000 Ar).");
    if (!data.seller_phone || !/^0(32|33|34|37|38)\s?\d{2}\s?\d{3}\s?\d{2}$/.test(data.seller_phone)) fieldError("sell-phone", "Numéro Mobile Money vendeur invalide (ex: 034 XX XXX XX).");
    if (!data.account_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.account_email)) fieldError("sell-account-email", "Email principal du compte invalide.");
    if (!data.account_password) fieldError("sell-account-password", "Le mot de passe du compte est obligatoire.");
    if (this.sellImages.length === 0) fieldError("sell-images-input", "Ajoutez au moins une capture d'écran comme preuve.");
    if (this.sellImages.length > 50) fieldError("sell-images-input", "Maximum 50 images.");

    if (firstInvalid) {
      showError("Veuillez corriger les champs indiqués en rouge.");
      try { firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
      if (firstInvalid.type !== "file") {
        try { firstInvalid.focus({ preventScroll: true }); } catch (e) { firstInvalid.focus(); }
      }
      return;
    }

    let account;
    try {
      account = AccountStoreModel.add(data, AuthModel.currentUser);
    } catch (err) {
      return showError(err.message || "Enregistrement de l'annonce impossible.");
    }
    NotificationStoreModel.add(
      ADMIN_USER_ID,
      "moderation_pending",
      "Nouvelle annonce à modérer",
      `${account.game_type} — « ${account.title} » par ${account.seller_name}.`,
      { account_id: account.id }
    );
    SmsStoreModel.send(
      ADMIN_SMS_PHONE,
      `MickaStore : Nouvelle annonce ${account.game_type} #${account.id.slice(-4)} en attente de modération.`,
      "admin_moderation",
      account.id
    );
    this.closeSell();
    SellView.reset(this.sellImages);
    ToastView.showLux("Annonce envoyée — en attente de modération");
    AccountsView.render();
    const wrapper = document.getElementById("seller-panel");
    if (wrapper) {
      wrapper.classList.remove("hidden");
      AccountsView.renderSellerList();
    }
    AccountsView.updateNotificationBadge();
  }

  static reserve(accountId) {
    const account = AccountStoreModel.find(accountId);
    if (!account) return;
    if (!AuthModel.currentUser) {
      AccountsView.closeDetail();
      ModalAnimation.open(document.getElementById("auth-gate"));
      document.body.style.overflow = "hidden";
      return;
    }
    if (account.status !== "en_ligne") {
      ToastView.show("Ce compte n'est plus disponible");
      AccountsView.openDetail(accountId);
      return;
    }
    const reserved = AccountStoreModel.reserve(accountId, AuthModel.currentUser.id);
    if (!reserved) {
      ToastView.show("Réservation impossible - compte déjà réservé");
      return;
    }
    CartModel.addAccount(reserved, AuthModel.currentUser.id);
    CartView.render();
    AccountsView.render();
    AccountsView.closeDetail();
    CartController.open();
    ToastView.showLux("Compte réservé 15 minutes - finalisez votre paiement");
  }
}

class NotificationController {
  static open() {
    if (!AuthModel.currentUser) {
      ToastView.show("Connectez-vous pour voir vos notifications");
      return;
    }
    AccountsView.renderNotifications();
    const drawer = document.getElementById("notifications-drawer");
    const overlay = document.getElementById("notifications-overlay");
    if (!drawer || !overlay) return;
    overlay.classList.remove("hidden");
    drawer.classList.remove("translate-x-full");
    document.body.style.overflow = "hidden";
    setTimeout(() => {
      NotificationStoreModel.markAllRead(AuthModel.currentUser.id);
      AccountsView.updateNotificationBadge();
    }, 800);
  }

  static close() {
    const drawer = document.getElementById("notifications-drawer");
    const overlay = document.getElementById("notifications-overlay");
    overlay?.classList.add("hidden");
    drawer?.classList.add("translate-x-full");
    document.body.style.overflow = "";
  }
}

class ReservationTicker {
  static init() {
    setInterval(() => this.tick(), 1000);
  }

  static tick() {
    const expired = AccountStoreModel.expireReservations();
    if (expired.length) {
      expired.forEach((id) => {
        CartModel.removeAccountSilently(id);
        const modal = document.getElementById("account-modal");
        if (modal && modal.dataset.accountId === id && !modal.classList.contains("hidden")) {
          AccountsView.closeDetail();
        }
      });
      CartView.render();
      AccountsView.render();
      ToastView.show("Réservation expirée - le compte est de nouveau en vente");
    }

    document.querySelectorAll(".js-account-countdown").forEach((el) => {
      const until = Number(el.dataset.until || 0);
      el.textContent = AccountsView.countdownText(until);
      if (until && until <= Date.now()) el.textContent = "00:00";
    });
    document.querySelectorAll(".js-cart-countdown").forEach((el) => {
      const until = Number(el.dataset.until || 0);
      el.textContent = AccountsView.countdownText(until);
      if (until && until <= Date.now()) el.textContent = "00:00";
    });
  }
}

class StorageSyncController {
  static seenStatuses = null;

  static snapshot() {
    this.seenStatuses = new Set(
      TransactionStoreModel.transactions.map((tx) => tx.id + ":" + tx.status)
    );
  }

  static init() {
    this.snapshot();
    window.addEventListener("storage", (event) => {
      if (!event.key) return;
      if (event.key === AccountStoreModel.KEY) {
        AccountStoreModel.load();
        AccountsView.render();
        AccountsView.renderSellerList();
        CartView.render();
      }
      if (event.key === "mickastore_cart") {
        Storage.load();
        CartView.render();
      }
      if (event.key === TransactionStoreModel.KEY) {
        TransactionStoreModel.load();
        const user = AuthModel.currentUser;
        if (user && this.seenStatuses) {
          TransactionStoreModel.forBuyer(user.id).forEach((tx) => {
            if (tx.status === "valide" && !this.seenStatuses.has(tx.id + ":valide")) {
              ToastView.showLux("Paiement validé — vos accès secrets sont disponibles !", 4500);
            }
            if (tx.status === "rejete" && !this.seenStatuses.has(tx.id + ":rejete")) {
              ToastView.show("Un paiement a été rejeté — vérifiez votre historique", 4000);
            }
          });
        }
        this.snapshot();
        const filter = document.querySelector(".filter-tab.active")?.dataset.filter || "all";
        HistoriqueView.render(filter);
      }
      if (event.key === NotificationStoreModel.KEY) {
        NotificationStoreModel.load();
        AccountsView.updateNotificationBadge();
        AccountsView.renderNotifications();
      }
      if (event.key === SmsStoreModel.KEY) SmsStoreModel.load();
      if (event.key === AuditStoreModel.KEY) AuditStoreModel.load();
    });
  }
}

console.log("MarketControllers loaded");
