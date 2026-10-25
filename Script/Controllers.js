/**
 * ==========================================
 * CONTROLLER — Couche logique (Controllers.js)
 * ==========================================
 * Gère les événements, la navigation, et
 * orchestre Model <-> View.
 */

class NavigationController {
  static navigate(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Show target page
    const target = document.getElementById('page-' + pageId);
    if (target) {
      target.classList.add('active');
    }

    // Update bottom nav
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.page === pageId) {
        item.classList.add('active');
      }
    });

    // Scroll to top
    window.scrollTo(0, 0);

    // Render page content
    this.renderPage(pageId);
  }

  static renderPage(pageId) {
    switch (pageId) {
      case 'home':
        HomeView.render(GameModel.getFilteredGames(''));
        break;
      case 'detail':
        DetailView.render(GameModel.currentGame);
        break;
      case 'profil':
        ProfilView.render();
        break;
      case 'historique':
        HistoriqueView.render('all');
        break;
      case 'support':
        break; // Chat is already in DOM
    }
  }

  static showDetail(gameId) {
    GameModel.setGame(gameId);
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-detail').classList.add('active');
    window.scrollTo(0, 0);
    DetailView.render(GameModel.currentGame);
  }

  static goBack() {
    NavigationController.navigate('home');
  }
}

class HomeController {
  static init() {
    // Game card clicks
    document.getElementById('games-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.game-card');
      if (card) {
        const gameId = card.dataset.gameId;
        NavigationController.showDetail(gameId);
      }
    });

    // Search
    document.getElementById('search-input').addEventListener('input', (e) => {
      const query = e.target.value;
      const games = GameModel.getFilteredGames(query);
      HomeView.render(games);
    });

    // Category tabs
    document.querySelectorAll('.cat-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
      });
    });
  }
}

class DetailController {
  static init() {
    // Back button
    document.getElementById('btn-back').addEventListener('click', () => {
      NavigationController.goBack();
    });

    // Service tabs
    document.getElementById('service-tabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.service-tab');
      if (tab) {
        document.querySelectorAll('.service-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        GameModel.setService(tab.dataset.service);
        DetailView.render(GameModel.currentGame);
      }
    });

    // Add to cart
    document.getElementById('products-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.add-to-cart-btn');
      if (btn) {
        const productId = btn.dataset.productId;
        const product = GameModel.currentGame.products.find(p => p.id === productId);
        if (product) {
          const uid = UserModel.getGameId(product.gameId);
          if (!uid) {
            ToastView.show('⚠️ Renseignez votre UID dans le profil avant de commander');
            return;
          }
          const count = CartModel.addItem(product, uid);
          ToastView.show(`✅ ${product.amount} ajouté au panier`);
          CartView.render();
        }
      }
    });
  }
}

class ProfilController {
  static init() {
    // Game selection in wallet
    document.getElementById('wallet-games-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.wallet-game-card');
      if (card) {
        const gameId = card.dataset.gameId;
        NavigationController.showDetail(gameId);
      }
    });

    // Wallet actions
    document.getElementById('btn-wallet-recharge').addEventListener('click', () => {
      ToastView.show('➕ Recharge de balance — Fonctionnalité bientôt disponible');
    });

    document.getElementById('btn-wallet-withdraw').addEventListener('click', () => {
      ToastView.show('💰 Retrait — Fonctionnalité bientôt disponible');
    });

    document.getElementById('btn-wallet-activity').addEventListener('click', () => {
      NavigationController.navigate('historique');
    });

    // Menu items
    document.querySelectorAll('.menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        switch (action) {
          case 'settings':
            ToastView.show('⚙️ Paramètres — Bientôt disponible');
            break;
          case 'notifications':
            ToastView.show(' Notifications — Bientôt disponible');
            break;
          case 'help':
            NavigationController.navigate('support');
            break;
          case 'terms':
            ToastView.show('📄 Conditions — Bientôt disponible');
            break;
          case 'logout':
            UserModel.logout();
            ToastView.show(' Déconnexion réussie');
            HeaderView.render();
            break;
        }
      });
    });
  }
}

class HistoriqueController {
  static init() {
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        HistoriqueView.render(tab.dataset.filter);
      });
    });
  }
}

class CartController {
  static init() {
    // Open cart
    document.getElementById('btn-cart-header').addEventListener('click', () => {
      document.getElementById('cart-drawer').classList.add('open');
      document.getElementById('cart-overlay').classList.add('open');
      CartView.render();
    });

    // Close cart
    document.getElementById('btn-close-cart').addEventListener('click', CartController.close);
    document.getElementById('cart-overlay').addEventListener('click', CartController.close);

    // Remove items
    document.getElementById('cart-items').addEventListener('click', (e) => {
      const btn = e.target.closest('.cart-remove-btn');
      if (btn) {
        const productId = btn.dataset.productId;
        CartModel.removeItem(productId);
        CartView.render();
        ToastView.show('️ Produit retiré du panier');
      }
    });

    // Checkout
    document.getElementById('btn-checkout').addEventListener('click', () => {
      if (CartModel.items.length === 0) {
        ToastView.show('⚠️ Votre panier est vide');
        return;
      }

      // Create orders
      CartModel.items.forEach(item => {
        const order = new Order(
          'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase(),
          item.gameId,
          item.productName,
          item.productId,
          item.productName,
          item.price * item.quantity,
          item.uid,
          'pending',
          new Date().toISOString()
        );
        OrderStoreModel.addOrder(order);
      });

      // Deduct balance
      const total = CartModel.total;
      if (UserModel.balanceAr >= total) {
        UserModel.balanceAr -= total;
        // Mark orders as completed
        OrderStoreModel.orders.forEach(o => {
          if (o.status === 'pending') o.status = 'completed';
        });
        OrderStoreModel.save();
        ToastView.show('✅ Commande validée ! Livraison en cours...');
      } else {
        ToastView.show('⚠️ Solde insuffisant. Rechargez votre compte.');
      }

      CartModel.clear();
      HeaderView.render();
      CartView.render();
      HeaderView.updateCartBadge();
    });
  }

  static close() {
    document.getElementById('cart-drawer').classList.remove('open');
    document.getElementById('cart-overlay').classList.remove('open');
  }
}

class ChatController {
  static init() {
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('btn-send-chat');

    const send = () => {
      const text = input.value.trim();
      if (!text) return;

      ChatView.addMessage(text, true);
      input.value = '';

      // Simulate AI response
      setTimeout(() => {
        const response = ChatController.getResponse(text);
        ChatView.addMessage(response);
      }, 800);
    };

    sendBtn.addEventListener('click', send);
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') send();
    });

    // Quick actions
    document.getElementById('chat-quick-actions').addEventListener('click', (e) => {
      const btn = e.target.closest('.quick-action-btn');
      if (btn) {
        const action = btn.dataset.action;
        if (action === 'recharge') {
          ChatView.addMessage('👉 Pour recharger, allez sur l\'Accueil, sélectionnez un jeu, ajoutez un produit au panier, puis validez la commande.');
        } else if (action === 'commande') {
          ChatView.addMessage('📋 Votre dernière commande est en cours de traitement. Vous pouvez la suivre dans l\'onglet Historique.');
        }
      }
    });

    // Close chat
    document.getElementById('btn-close-chat').addEventListener('click', () => {
      document.getElementById('page-support').classList.remove('active');
      NavigationController.navigate('home');
    });
  }

  static getResponse(text) {
    const lower = text.toLowerCase();

    if (lower.includes('recharg') || lower.includes('top up') || lower.includes('diamond')) {
      return 'Pour recharger votre compte :\n1. Allez sur l\'Accueil\n2. Sélectionnez un jeu\n3. Ajoutez un produit au panier\n4. Validez la commande avec Mobile Money (Orange, Airtel, Mvola/Yas)';
    }
    if (lower.includes('commande') || lower.includes('historique') || lower.includes('suivi')) {
      return '📋 Vous pouvez suivre vos commandes dans l\'onglet Historique. Les commandes en attente sont traitées en 1-5 minutes.';
    }
    if (lower.includes('prix') || lower.includes('tarif') || lower.includes('coût')) {
      return '💰 Nos prix sont les meilleurs du marché ! Les prix sont affichés en Ariary (Ar). Paiement via Mobile Money.';
    }
    if (lower.includes('paiement') || lower.includes('mobile money') || lower.includes('orange') || lower.includes('airtel')) {
      return '💳 Moyens de paiement acceptés :\n• Orange Money : 032 65 290 99\n• Airtel Money : 033 36 665 25\n• Mvola / Yas : 034 80 970 30';
    }
    if (lower.includes('uid') || lower.includes('id joueur') || lower.includes('identifiant')) {
      return '🎮 Pour chaque jeu, vous devez renseigner votre UID (ID Joueur) :\n• Free Fire : UID 8 chiffres\n• PUBG Mobile : ID Joueur\n• MLBB : ID Joueur\nVous pouvez les modifier dans le profil.';
    }
    if (lower.includes('bonjour') || lower.includes('salut') || lower.includes('hello')) {
      return '👋 Bonjour ! Bienvenue sur MickaStore ! Je peux vous aider avec :\n• Recharge de jeux\n• Suivi de commandes\n• Informations de paiement\n• Tout ce que vous voulez !';
    }
    if (lower.includes('merci')) {
      return '🙏 De rien ! N\'hésitez pas si vous avez d\'autres questions. Bonne recharge !';
    }
    if (lower.includes('agent') || lower.includes('humain')) {
      return '👨‍💼 Un agent va vous prendre en charge dans quelques instants. Merci de patienter !';
    }

    return '🤖 Merci pour votre message ! Un agent va vous répondre sous peu. En attendant, vous pouvez :\n• Parcourir les jeux sur l\'Accueil\n• Vérifier vos commandes dans Historique\n• Gérer votre profil dans Compte';
  }
}

class BalanceController {
  static init() {
    // Add balance
    document.getElementById('btn-add-balance').addEventListener('click', () => {
      ToastView.show('➕ Recharge de balance — Bientôt disponible');
    });

    // Diamonds
    document.getElementById('btn-diamonds').addEventListener('click', () => {
      ToastView.show('💎 ' + UserModel.diamonds + ' diamants disponibles');
    });
  }
}
