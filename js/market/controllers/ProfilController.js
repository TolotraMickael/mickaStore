// @ts-nocheck

export class ProfilController {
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

globalThis.ProfilController = ProfilController;
