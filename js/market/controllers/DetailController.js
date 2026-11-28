// @ts-nocheck

export class DetailController {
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

globalThis.DetailController = DetailController;
