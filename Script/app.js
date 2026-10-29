/**
 * APP - Bootstrap
 */
document.addEventListener('DOMContentLoaded', () => {
    if (window.__mickaStoreBooted) return;
    window.__mickaStoreBooted = true;

    if (window.Components) window.Components.mount();

    GameModel.init();
    AuthModel.init();
    StoreModel.load();
    Storage.load();
    if (AuthModel.currentUser) {
        UserModel.applyUser(AuthModel.currentUser);
    }
    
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
    
    document.getElementById('bottom-nav')?.addEventListener('click', (e) => {
        const navCart = e.target.closest('#nav-cart-btn');
        if (navCart) {
            if (!AuthModel.currentUser) {
                ModalAnimation.open(document.getElementById("auth-gate"));
                document.body.style.overflow = "hidden";
                return;
            }
            CartController.open();
            return;
        }
        const navItem = e.target.closest('.nav-item[data-page]');
        if (navItem) {
            if (navItem.dataset.page === 'profil' && !AuthModel.currentUser) {
                ModalAnimation.open(document.getElementById("auth-gate"));
                document.body.style.overflow = "hidden";
                return;
            }
            NavigationController.navigate(navItem.dataset.page);
        }
    });
    
    try {
        lucide.createIcons();
    } catch (e) {}
    
    console.log('MickaStore initialized');
});
