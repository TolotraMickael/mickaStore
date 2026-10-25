/**
 * APP - Bootstrap
 */
document.addEventListener('DOMContentLoaded', () => {
    GameModel.init();
    AuthModel.init();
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
    
    HomeController.init();
    DetailController.init();
    CartController.init();
    ProfilController.init();
    HistoriqueController.init();
    AIController.init();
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
