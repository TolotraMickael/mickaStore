// @ts-nocheck

export class ShopTabsController {
  static current = "recharges";

  static init() {
    document.getElementById("shop-tabs")?.addEventListener("click", (e) => {
      const button = e.target.closest("[data-shop-tab]");
      if (button) this.show(button.dataset.shopTab);
    });
  }

  static show(tab = "recharges") {
    this.current = tab === "comptes" ? "comptes" : "recharges";
    const isComptes = this.current === "comptes";

    const tabs = document.getElementById("shop-tabs");
    tabs?.classList.remove("hidden");
    tabs?.querySelectorAll("[data-shop-tab]").forEach((button) => {
      const active = button.dataset.shopTab === this.current;
      button.classList.toggle("active", active);
      button.classList.toggle("bg-gradient-to-r", active);
      button.classList.toggle("from-instagram-purple", active);
      button.classList.toggle("via-instagram-rose", active);
      button.classList.toggle("to-instagram-orange", active);
      button.classList.toggle("text-white", active);
      button.classList.toggle("text-instagram-textSecondary", !active);
      button.classList.toggle("dark:text-neutral-400", !active);
    });

    document.getElementById("shop-proofs")?.classList.remove("hidden");

    const pages = [
      document.getElementById("page-home"),
      document.getElementById("page-comptes"),
    ];
    pages.forEach((page) => {
      if (!page) return;
      const active =
        (page.id === "page-comptes") === isComptes;
      page.classList.toggle("active", active);
      if (active) {
        page.classList.remove("animate-fade-in");
        void page.offsetWidth;
        page.classList.add("animate-fade-in");
      }
    });

    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.page === "boutique");
    });

    if (isComptes) {
      AccountsView.render();
      AccountsView.renderSellerList();
    } else {
      HomeView.render(
        GameModel.getFilteredGames(
          document.getElementById("search-input")?.value || "",
          "all",
        ),
      );
    }

    if (window.location.hash !== "#boutique") {
      window.history.replaceState(null, "", "#boutique");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  static hide() {
    document.getElementById("shop-tabs")?.classList.add("hidden");
    document.getElementById("shop-proofs")?.classList.add("hidden");
  }
}

globalThis.ShopTabsController = ShopTabsController;
