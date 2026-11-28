/**
 * APP - Bootstrap
 */
document.addEventListener("DOMContentLoaded", async () => {
  if (window.__mickaStoreBooted) return;
  window.__mickaStoreBooted = true;

  const bootStartedAt = Date.now();

  if (window.Components) window.Components.mount();

  const copyrightYear = document.getElementById("copyright-year");
  if (copyrightYear) copyrightYear.textContent = new Date().getFullYear();

  GameModel.init();
  AuthModel.init();
  StoreModel.load();
  Storage.load();
  await Promise.all([
    AuthModel.hydrateBackendSession(),
    GameModel.hydrateBackendCatalog(),
  ]);
  if (AuthModel.currentUser) {
    UserModel.applyUser(AuthModel.currentUser);
    await UserModel.hydrateBackendPlayerProfiles();
  }

  await StoreModel.hydrateBackend();

  AuthController.init();

  HeaderView.render();
  HomeView.render(GameModel.getFilteredGames("", "all"));
  CartView.render();
  ProfilView.render();
  HistoriqueView.render("all");
  AccountsView.render();
  AccountsView.renderSellerList();
  AccountsView.renderNotifications();
  AccountsView.updateNotificationBadge();

  ShopTabsController.init();
  HomeController.init();
  DetailController.init();
  CartController.init();
  ProfilController.init();
  HistoriqueController.init();
  AIController.init();
  AccountsController.init();
  ReservationTicker.init();
  StorageSyncController.init();
  ThemeController.init();
  HeaderView.render();

  const initialPage = window.location.hash.replace(/^#/, "");
  if (
    ["home", "boutique", "comptes", "historique", "profil"].includes(
      initialPage,
    )
  ) {
    NavigationController.navigate(initialPage);
  } else {
    ShopTabsController.show("recharges");
  }

  const handleNavClick = (e) => {
    const navCart = e.target.closest(".nav-cart-btn");
    if (navCart) {
      if (!AuthModel.currentUser) {
        ModalAnimation.open(document.getElementById("auth-gate"));
        document.body.style.overflow = "hidden";
        return;
      }
      CartController.open();
      return;
    }
    const navItem = e.target.closest(".nav-item[data-page]");
    if (navItem) {
      if (navItem.dataset.page === "profil" && !AuthModel.currentUser) {
        ModalAnimation.open(document.getElementById("auth-gate"));
        document.body.style.overflow = "hidden";
        return;
      }
      NavigationController.navigate(navItem.dataset.page);
    }
  };
  document
    .querySelectorAll("#desktop-nav, #bottom-nav")
    .forEach((nav) => nav.addEventListener("click", handleNavClick));

  try {
    lucide.createIcons();
  } catch (e) {}

  // Squelette d'accueil : durée minimale pour éviter un flash imperceptible.
  const remainingSkeleton = 350 - (Date.now() - bootStartedAt);
  if (remainingSkeleton > 0) {
    await new Promise((resolve) => setTimeout(resolve, remainingSkeleton));
  }
  document.body.classList.remove("app-booting");

  console.log("MickaStore initialized");
});
