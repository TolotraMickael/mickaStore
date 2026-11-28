// @ts-nocheck

export class NavigationController {
  static navigate(pageId) {
    if (pageId === "home" || pageId === "comptes" || pageId === "boutique") {
      const tab =
        pageId === "comptes"
          ? "comptes"
          : pageId === "home"
            ? "recharges"
            : ShopTabsController.current;
      ShopTabsController.show(tab);
      return;
    }
    ShopTabsController.hide();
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
    ShopTabsController.hide();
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
    NavigationController.navigate("boutique");
  }
}

globalThis.NavigationController = NavigationController;
