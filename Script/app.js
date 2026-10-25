/**
 * ==========================================
 * APP — Bootstrap (app.js)
 * ==========================================
 * Initialise le modèle, les vues et les
 * contrôleurs au chargement de la page.
 */

document.addEventListener('DOMContentLoaded', () => {

  // ─── 1. INITIALISER LE MODÈLE ───
  GameModel.init();

  // ─── 2. INITIALISER LES VUES ───
  HeaderView.render();
  HomeView.render(GameModel.games);
  CartView.render();

  // ─── 3. INITIALISER LES CONTRÔLEURS ───
  HomeController.init();
  DetailController.init();
  ProfilController.init();
  HistoriqueController.init();
  CartController.init();
  ChatController.init();
  BalanceController.init();

  // ─── 4. NAVIGATION BOTTOM BAR ───
  document.getElementById('bottom-nav').addEventListener('click', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (navItem) {
      const page = navItem.dataset.page;

      // External pages (Profil, Historique)
      if (page === 'profil') {
        window.location.href = 'Profil.html';
        return;
      }
      if (page === 'historique') {
        window.location.href = 'Historique.html';
        return;
      }

      // Internal pages (SPA)
      NavigationController.navigate(page);
    }
  });

  // ─── 5. TOGGLE CART (mobile) ───
  // Already handled in CartController

  // ─── 6. FLOATING TUTORIAL ───
  document.getElementById('btn-tutorial').addEventListener('click', () => {
    ChatController.init();
    ChatView.addMessage('🎓 Voici comment utiliser MickaStore :\n\n1. Sélectionnez un jeu sur l\'Accueil\n2. Ajoutez un produit au panier\n3. Validez avec Mobile Money\n4. Suivez votre commande dans Historique');
    NavigationController.navigate('support');
  });

  // ─── 7. DOWNLOAD BUTTON ───
  document.getElementById('btn-download').addEventListener('click', () => {
    ToastView.show('📱 Téléchargez l\'app MickaStore — Bientôt disponible sur l\'App Store et Google Play');
  });

  // ─── 8. ADMIN BADGE ───
  // Keep admin badge visible

  console.log('✅ MickaStore initialisé avec succès (MVC)');
  console.log('📦 Games:', GameModel.games.length);
  console.log('🛒 Cart items:', CartModel.count);
  console.log('👤 User:', UserModel.name || 'Invité');
  console.log(' Orders:', OrderStoreModel.orders.length);

});
