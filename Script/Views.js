/**
 * ==========================================
 * VIEW — Couche rendu UI (Views.js)
 * ==========================================
 * Chaque classe View gère le rendu HTML d'une
 * section de la page à partir du Modèle.
 */

// ─── VIEW : Header / Balance ───
class HeaderView {
  static render() {
    document.getElementById('balance-ar').textContent = UserModel.balanceAr.toLocaleString('fr-FR');
    document.getElementById('balance-diamonds').textContent = UserModel.diamonds;
    document.getElementById('wallet-balance').textContent = UserModel.balanceAr.toLocaleString('fr-FR');
    document.getElementById('wallet-diamonds').textContent = UserModel.diamonds;
  }

  static updateCartBadge() {
    const count = CartModel.count;
    document.getElementById('cart-badge-header').textContent = count;
  }
}

// ─── VIEW : Home (Games Grid) ───
class HomeView {
  static render(games) {
    const grid = document.getElementById('games-grid');
    if (!grid) return;

    if (games.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 40px 0;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#8e8e8e" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <p>Aucun jeu trouvé</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = games.map(game => `
      <div class="game-card" data-game-id="${game.id}">
        <div class="game-card-image">
          <img src="${game.image}" alt="${game.name}" loading="lazy" />
          <div class="game-card-overlay">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </div>
        </div>
        <div class="game-card-info">
          <h3 class="game-card-name">${game.name}</h3>
          <div class="game-card-meta">
            <span class="status-dot green"></span>
            <span class="game-card-currency">Recharge ${game.currency}</span>
          </div>
        </div>
      </div>
    `).join('');
  }
}

// ─── VIEW : Detail Page (Game + Products) ───
class DetailView {
  static render(game) {
    if (!game) return;

    // Banner
    const banner = document.getElementById('game-banner');
    document.getElementById('detail-game-title').textContent = game.name;
    document.getElementById('detail-game-desc').textContent = game.description;

    // Service tabs visibility
    const serviceTabs = document.getElementById('service-tabs');
    const isRecharge = GameModel.currentService === 'recharge';
    serviceTabs.style.display = isRecharge ? 'flex' : 'none';

    // Products
    const grid = document.getElementById('products-grid');
    const products = GameModel.getProductsForService();

    if (products.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 40px 0;">
          <p>Aucun produit disponible pour ce service</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = products.map(product => `
      <div class="product-card" data-product-id="${product.id}">
        ${product.badge ? `<span class="product-badge ${product.badge}">${product.badge}</span>` : ''}
        <div class="product-image">
          <span class="product-currency-icon">💎</span>
        </div>
        <div class="product-info">
          <h3 class="product-amount">${product.amount}</h3>
          <span class="product-bonus">${product.bonus}</span>
          <span class="product-price">${product.price.toLocaleString('fr-FR')} <span class="price-unit">AR</span></span>
        </div>
        <button class="add-to-cart-btn" data-product-id="${product.id}">AJOUTER</button>
      </div>
    `).join('');
  }
}

// ─── VIEW : Profil (Wallet + Games + IDs) ───
class ProfilView {
  static render() {
    // Wallet games grid
    const walletGrid = document.getElementById('wallet-games-grid');
    if (walletGrid) {
      walletGrid.innerHTML = GameModel.games.slice(0, 4).map(game => `
        <div class="wallet-game-card" data-game-id="${game.id}">
          <img src="${game.image}" alt="${game.name}" loading="lazy" />
          <span class="wallet-game-name">${game.name.toUpperCase()}</span>
        </div>
      `).join('');
    }

    // My game IDs
    const idsList = document.getElementById('my-ids-list');
    if (idsList) {
      const ids = GameModel.games.map(game => ({
        game: game,
        uid: UserModel.getGameId(game.id)
      }));

      if (ids.every(i => !i.uid)) {
        idsList.innerHTML = `
          <div class="empty-ids">
            <p>Renseignez vos identifiants de jeu depuis l'Accueil</p>
          </div>
        `;
      } else {
        idsList.innerHTML = ids.filter(i => i.uid).map(item => `
          <div class="id-card">
            <div class="id-game-info">
              <img src="${item.game.image}" alt="${item.game.name}" />
              <div>
                <span class="id-game-name">${item.game.name}</span>
                <span class="id-game-currency">${item.game.currency}</span>
              </div>
            </div>
            <div class="id-value">
              <span class="id-label">UID</span>
              <span class="id-uid">${item.uid}</span>
            </div>
          </div>
        `).join('');
      }
    }
  }
}

// ─── VIEW : Historique (Orders List) ───
class HistoriqueView {
  static render(filter) {
    const list = document.getElementById('history-list');
    if (!list) return;

    let orders = OrderStoreModel.getOrders(filter || 'all');

    if (orders.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#8e8e8e" stroke-width="1.5"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/></svg>
          <p>Aucune commande pour le moment</p>
        </div>
      `;
      return;
    }

    const statusConfig = {
      pending: { label: 'En attente', color: '#FF9500', bg: 'rgba(255,149,0,0.1)' },
      completed: { label: 'Livrée', color: '#34C759', bg: 'rgba(52,199,89,0.1)' },
      cancelled: { label: 'Annulée', color: '#FF3B30', bg: 'rgba(255,59,48,0.1)' }
    };

    list.innerHTML = orders.map(order => {
      const config = statusConfig[order.status] || statusConfig.pending;
      const game = GameModel.getGame(order.gameId);
      const date = new Date(order.date);
      const dateStr = date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
      const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

      return `
        <div class="order-card">
          <div class="order-header">
            <div class="order-game-info">
              <img src="${game ? game.image : ''}" alt="${game ? game.name : ''}" />
              <div>
                <span class="order-game-name">${game ? game.name : 'Inconnu'}</span>
                <span class="order-product">${order.productName}</span>
              </div>
            </div>
            <span class="order-status" style="color: ${config.color}; background: ${config.bg}">
              ${config.label}
            </span>
          </div>
          <div class="order-details">
            <div class="order-detail-row">
              <span>Montant :</span>
              <span class="order-price">${order.amount}</span>
            </div>
            <div class="order-detail-row">
              <span>Prix :</span>
              <span class="order-price">${order.price.toLocaleString('fr-FR')} Ar</span>
            </div>
            ${order.uid ? `
            <div class="order-detail-row">
              <span>UID :</span>
              <span class="order-uid">${order.uid}</span>
            </div>` : ''}
            <div class="order-detail-row">
              <span>Date :</span>
              <span>${dateStr} à ${timeStr}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

// ─── VIEW : Cart Drawer ───
class CartView {
  static render() {
    const container = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');

    if (!container) return;

    if (CartModel.items.length === 0) {
      container.innerHTML = '<div class="empty-cart"><p>Votre panier est vide</p></div>';
      if (totalEl) totalEl.textContent = '0 Ar';
      return;
    }

    container.innerHTML = CartModel.items.map(item => {
      const game = GameModel.getGame(item.gameId);
      return `
        <div class="cart-item">
          <div class="cart-item-left">
            ${game ? `<img src="${game.image}" alt="${game.name}" class="cart-item-img" />` : ''}
            <div>
              <span class="cart-item-name">${item.productName}</span>
              <span class="cart-item-uid">UID: ${item.uid}</span>
              <span class="cart-item-qty">x${item.quantity}</span>
            </div>
          </div>
          <div class="cart-item-right">
            <span class="cart-item-price">${(item.price * item.quantity).toLocaleString('fr-FR')} Ar</span>
            <button class="cart-remove-btn" data-product-id="${item.productId}">✕</button>
          </div>
        </div>
      `;
    }).join('');

    if (totalEl) {
      totalEl.textContent = CartModel.total.toLocaleString('fr-FR') + ' Ar';
    }

    HeaderView.updateCartBadge();
  }
}

// ─── VIEW : Toast ───
class ToastView {
  static show(message, duration = 3000) {
    const toast = document.getElementById('toast');
    const msg = document.getElementById('toast-message');
    if (!toast || !msg) return;

    msg.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }
}

// ─── VIEW : Chat Messages ───
class ChatView {
  static addMessage(text, isUser = false) {
    const container = document.getElementById('chat-messages');
    if (!container) return;

    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    const msgHTML = isUser
      ? `<div class="chat-msg user-msg"><div class="msg-bubble user-bubble"><p>${text}</p><span class="msg-time">${time}</span></div></div>`
      : `<div class="chat-msg ai-msg"><div class="msg-bubble"><p>${text}</p><span class="msg-time">${time}</span></div></div>`;

    container.insertAdjacentHTML('beforeend', msgHTML);
    container.scrollTop = container.scrollHeight;
  }

  static clear() {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    container.innerHTML = `
      <div class="chat-msg ai-msg">
        <div class="msg-bubble">
          <p>👋 Bonjour ! Bienvenue sur <strong>MickaStore</strong> !</p>
          <p>Comment puis-je vous aider aujourd'hui ?</p>
          <span class="msg-time">Maintenant</span>
        </div>
      </div>
    `;
  }
}
