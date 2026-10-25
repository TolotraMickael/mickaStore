/**
 * ==========================================
 * MODEL — Couche données (Models.js)
 * ==========================================
 * Gère toutes les données : jeux, produits,
 * panier, commandes, utilisateur, balance.
 * Persistance via localStorage.
 */

// ─── GAME MODEL ───
class Game {
  constructor(id, name, image, description, currency, uidRequired) {
    this.id = id;
    this.name = name;
    this.image = image;
    this.description = description;
    this.currency = currency;       // "Diamonds", "UC", "Gold"
    this.uidRequired = uidRequired; // true/false
    this.products = [];
  }

  addProduct(product) {
    this.products.push(product);
  }
}

// ─── PRODUCT MODEL ───
class Product {
  constructor(id, gameId, amount, bonus, price, badge) {
    this.id = id;
    this.gameId = gameId;
    this.amount = amount;           // ex: 110 Diamonds
    this.bonus = bonus;             // ex: "100 + 10 BONUS"
    this.price = price;             // en Ar
    this.badge = badge || null;     // "CHEAPEST", "POPULAIRE", etc.
  }
}

// ─── ORDER MODEL ───
class Order {
  constructor(id, gameId, productName, productId, amount, price, uid, status, date) {
    this.id = id;
    this.gameId = gameId;
    this.productName = productName;
    this.productId = productId;
    this.amount = amount;
    this.price = price;
    this.uid = uid;
    this.status = status;           // "pending" | "completed" | "cancelled"
    this.date = date || new Date().toISOString();
  }
}

// ─── CART MODEL ───
class Cart {
  constructor() {
    this.items = [];
    this.load();
  }

  addItem(product, uid) {
    const existing = this.items.find(i => i.productId === product.id && i.uid === uid);
    if (existing) {
      existing.quantity++;
    } else {
      this.items.push({
        productId: product.id,
        gameId: product.gameId,
        productName: product.amount,
        price: product.price,
        quantity: 1,
        uid: uid
      });
    }
    this.save();
    return this.items.length;
  }

  removeItem(productId) {
    this.items = this.items.filter(i => i.productId !== productId);
    this.save();
  }

  clear() {
    this.items = [];
    this.save();
  }

  get total() {
    return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  get count() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  save() {
    try {
      localStorage.setItem('mickastore_cart', JSON.stringify(this.items));
    } catch (e) { /* silent */ }
  }

  load() {
    try {
      const data = localStorage.getItem('mickastore_cart');
      if (data) this.items = JSON.parse(data);
    } catch (e) { /* silent */ }
  }
}

// ─── USER MODEL ───
class User {
  constructor() {
    this.name = '';
    this.email = '';
    this.balanceAr = 0;
    this.diamonds = 15;
    this.gameIds = {};              // { gameId: uid }
    this.load();
  }

  login(name, email, password) {
    this.name = name;
    this.email = email;
    this.save();
  }

  register(name, email, password) {
    this.name = name;
    this.email = email;
    this.save();
  }

  logout() {
    this.name = '';
    this.email = '';
    this.balanceAr = 0;
    this.diamonds = 15;
    this.gameIds = {};
    this.save();
  }

  addBalance(amount) {
    this.balanceAr += amount;
    this.save();
  }

  setGameId(gameId, uid) {
    this.gameIds[gameId] = uid;
    this.save();
  }

  getGameId(gameId) {
    return this.gameIds[gameId] || '';
  }

  save() {
    try {
      localStorage.setItem('mickastore_user', JSON.stringify({
        name: this.name,
        email: this.email,
        balanceAr: this.balanceAr,
        diamonds: this.diamonds,
        gameIds: this.gameIds
      }));
    } catch (e) { /* silent */ }
  }

  load() {
    try {
      const data = localStorage.getItem('mickastore_user');
      if (data) {
        const parsed = JSON.parse(data);
        this.name = parsed.name || '';
        this.email = parsed.email || '';
        this.balanceAr = parsed.balanceAr || 0;
        this.diamonds = parsed.diamonds || 15;
        this.gameIds = parsed.gameIds || {};
      }
    } catch (e) { /* silent */ }
  }
}

// ─── ORDER STORE ───
class OrderStore {
  constructor() {
    this.orders = [];
    this.load();
  }

  addOrder(order) {
    this.orders.unshift(order);
    this.save();
  }

  getOrders(filter) {
    if (filter === 'all') return this.orders;
    return this.orders.filter(o => o.status === filter);
  }

  save() {
    try {
      localStorage.setItem('mickastore_orders', JSON.stringify(this.orders));
    } catch (e) { /* silent */ }
  }

  load() {
    try {
      const data = localStorage.getItem('mickastore_orders');
      if (data) this.orders = JSON.parse(data);
    } catch (e) { /* silent */ }
  }
}

// ─── DATA INITIALIZER ───
class DataInitializer {
  static init() {
    const games = [
      // Free Fire
      new Game('freefire', 'Free Fire', 'https://cdn-icons-png.flaticon.com/512/3670/3670394.png', 'Livraison instantanée. Via UID uniquement.', 'Diamonds', true),
      // PUBG Mobile
      new Game('pubg', 'PUBG Mobile', 'https://cdn-icons-png.flaticon.com/512/4612/4612460.png', 'Recharge UC instantanée. Via ID joueur.', 'UC', true),
      // Mobile Legends
      new Game('ml', 'Mobile Legends', 'https://cdn-icons-png.flaticon.com/512/5902/5902565.png', 'Recharge de diamants MLBB.', 'Diamonds', true),
      // Blood Strike
      new Game('bloodstrike', 'Blood Strike', 'https://cdn-icons-png.flaticon.com/512/7693/7693951.png', 'Recharge instantanée Blood Strike.', 'Gold', true),
      // Genshin Impact
      new Game('genshin', 'Genshin Impact', 'https://cdn-icons-png.flaticon.com/512/4712/4712345.png', 'Recharge de Genesis Crystals.', 'Crystals', true),
      // Valorant
      new Game('valorant', 'Valorant', 'https://cdn-icons-png.flaticon.com/512/7491/7491543.png', 'Recharge de VP (Valorant Points).', 'VP', true),
      // Call of Duty Mobile
      new Game('codm', 'COD Mobile', 'https://cdn-icons-png.flaticon.com/512/5503/5503731.png', 'Recharge de CP (COD Points).', 'CP', true),
      // Arena of Valor
      new Game('aov', 'Arena of Valor', 'https://cdn-icons-png.flaticon.com/512/6164/6164641.png', 'Recharge de gemmes AoV.', 'Gems', true),
      // Roblox
      new Game('roblox', 'Roblox', 'https://cdn-icons-png.flaticon.com/512/3670/3670652.png', 'Recharge de Robux.', 'Robux', true),
      // Fortnite
      new Game('fortnite', 'Fortnite', 'https://cdn-icons-png.flaticon.com/512/3670/3670617.png', 'Recharge de V-Bucks.', 'V-Bucks', true),
      // Clash Royale
      new Game('cr', 'Clash Royale', 'https://cdn-icons-png.flaticon.com/512/3670/3670588.png', 'Recharge de gemmes CR.', 'Gems', true),
      // Minecraft
      new Game('minecraft', 'Minecraft', 'https://cdn-icons-png.flaticon.com/512/3670/3670534.png', 'Recharge de Minecraft Coins.', 'Coins', true),
      // Honor of Kings
      new Game('hok', 'Honor of Kings', 'https://cdn-icons-png.flaticon.com/512/3670/3670478.png', 'Recharge de points HoK.', 'Points', true),
    ];

    // Products for Free Fire
    const ffProducts = [
      new Product('ff1', 'freefire', '110 Diamonds', '100 + 10 BONUS', 4532, 'CHEAPEST'),
      new Product('ff2', 'freefire', '231 Diamonds', '210 + 21 BONUS', 9064, null),
      new Product('ff3', 'freefire', '341 Diamonds', '310 + 31 BONUS', 13596, null),
      new Product('ff4', 'freefire', '462 Diamonds', '420 + 42 BONUS', 17922, null),
      new Product('ff5', 'freefire', '725 Diamonds', '660 + 65 BONUS', 27088, 'POPULAIRE'),
      new Product('ff6', 'freefire', '1440 Diamonds', '1320 + 120 BONUS', 48400, null),
      new Product('ff7', 'freefire', 'Monthly Pass', '7 jours BP', 22500, null),
      new Product('ff8', 'freefire', 'Weekly Pass', '7 jours BP', 7500, null),
      new Product('ff9', 'freefire', 'Elite Pass', '30 jours BP', 45000, 'HOT'),
      new Product('ff10', 'freefire', 'BP 5000', 'Gift BP', 15000, null),
      new Product('ff11', 'freefire', 'BP 10000', 'Gift BP x2', 28000, null),
      new Product('ff12', 'freefire', 'BP 20000', 'Gift BP x4', 52000, null),
      new Product('ff13', 'freefire', 'BP 50000', 'Gift BP x10', 120000, 'BEST'),
    ];
    ffProducts.forEach(p => games[0].addProduct(p));

    // Products for PUBG Mobile
    const pubgProducts = [
      new Product('p1', 'pubg', '60 UC', '60 UC', 3500, 'CHEAPEST'),
      new Product('p2', 'pubg', '325 UC', '300 + 25 BONUS', 17500, null),
      new Product('p3', 'pubg', '660 UC', '600 + 60 BONUS', 32000, null),
      new Product('p4', 'pubg', '1800 UC', '1600 + 200 BONUS', 80000, 'POPULAIRE'),
      new Product('p5', 'pubg', '3850 UC', '3500 + 350 BONUS', 165000, null),
      new Product('p6', 'pubg', 'Monthly Pass', '7 jours', 12000, null),
      new Product('p7', 'pubg', 'Weekly Pass', '7 jours', 4500, null),
      new Product('p8', 'pubg', 'BP 500', 'Gift BP', 8000, null),
      new Product('p9', 'pubg', 'BP 1000', 'Gift BP x2', 15000, null),
      new Product('p10', 'pubg', 'BP 2500', 'Gift BP x5', 35000, null),
      new Product('p11', 'pubg', 'BP 5000', 'Gift BP x10', 65000, null),
      new Product('p12', 'pubg', 'BP 10000', 'Gift BP x20', 120000, 'BEST'),
      new Product('p13', 'pubg', 'BP 25000', 'Gift BP x50', 280000, null),
    ];
    pubgProducts.forEach(p => games[1].addProduct(p));

    // Products for Mobile Legends
    const mlProducts = [
      new Product('ml1', 'ml', '86 Diamonds', '86 Diamonds', 5000, 'CHEAPEST'),
      new Product('ml2', 'ml', '172 Diamonds', '172 Diamonds', 10000, null),
      new Product('ml3', 'ml', '356 Diamonds', '356 Diamonds', 20000, null),
      new Product('ml4', 'ml', '514 Diamonds', '514 Diamonds', 30000, 'POPULAIRE'),
      new Product('ml5', 'ml', '706 Diamonds', '706 Diamonds', 40000, null),
      new Product('ml6', 'ml', '1044 Diamonds', '1044 Diamonds', 60000, null),
      new Product('ml7', 'ml', 'Weekly Pass', '7 jours', 8000, null),
      new Product('ml8', 'ml', 'Monthly Pass', '30 jours', 25000, null),
      new Product('ml9', 'ml', 'BP 100', 'Gift BP', 5000, null),
      new Product('ml10', 'ml', 'BP 500', 'Gift BP x5', 20000, null),
      new Product('ml11', 'ml', 'BP 1000', 'Gift BP x10', 38000, null),
      new Product('ml12', 'ml', 'BP 2500', 'Gift BP x25', 90000, null),
      new Product('ml13', 'ml', 'BP 5000', 'Gift BP x50', 170000, 'BEST'),
    ];
    mlProducts.forEach(p => games[2].addProduct(p));

    // Generic products for remaining games
    const genericProducts = [
      new Product('g1', null, '100 Units', '100 Units', 5000, 'CHEAPEST'),
      new Product('g2', null, '500 Units', '500 Units', 20000, null),
      new Product('g3', null, '1000 Units', '1000 Units', 38000, 'POPULAIRE'),
      new Product('g4', null, '2500 Units', '2500 Units', 85000, null),
      new Product('g5', null, '5000 Units', '5000 Units', 160000, null),
      new Product('g6', null, 'Weekly Pass', '7 jours', 8000, null),
      new Product('g7', null, 'Monthly Pass', '30 jours', 25000, null),
      new Product('g8', null, 'BP 100', 'Gift BP', 5000, null),
      new Product('g9', null, 'BP 500', 'Gift BP x5', 20000, null),
      new Product('g10', null, 'BP 1000', 'Gift BP x10', 38000, null),
      new Product('g11', null, 'BP 2500', 'Gift BP x25', 90000, null),
      new Product('g12', null, 'BP 5000', 'Gift BP x50', 170000, null),
      new Product('g13', null, 'BP 10000', 'Gift BP x100', 320000, 'BEST'),
    ];

    for (let i = 3; i < games.length; i++) {
      genericProducts.forEach(p => {
        const pid = p.id + '_' + i;
        const product = new Product(pid, games[i].id, p.amount, p.bonus, p.price, p.badge);
        games[i].addProduct(product);
      });
    }

    return games;
  }
}

// ─── GLOBAL INSTANCES ───
const GameModel = {
  games: [],
  currentGame: null,
  currentService: 'recharge',

  init() {
    this.games = DataInitializer.init();
  },

  getGame(id) {
    return this.games.find(g => g.id === id);
  },

  getFilteredGames(query) {
    if (!query || query.trim() === '') return this.games;
    const q = query.toLowerCase().trim();
    return this.games.filter(g => g.name.toLowerCase().includes(q));
  },

  setGame(gameId) {
    this.currentGame = this.getGame(gameId);
  },

  setService(service) {
    this.currentService = service;
  },

  getProductsForService() {
    if (!this.currentGame) return [];
    if (this.currentService === 'recharge') {
      return this.currentGame.products.filter(p => p.amount.includes('Diamonds') || p.amount.includes('UC') || p.amount.includes('Gold') || p.amount.includes('Crystals') || p.amount.includes('VP') || p.amount.includes('CP') || p.amount.includes('Gems') || p.amount.includes('Robux') || p.amount.includes('V-Bucks') || p.amount.includes('Coins') || p.amount.includes('Points'));
    }
    return this.currentGame.products.filter(p => !p.amount.includes('Diamonds') && !p.amount.includes('UC') && !p.amount.includes('Gold') && !p.amount.includes('Crystals') && !p.amount.includes('VP') && !p.amount.includes('CP') && !p.amount.includes('Gems') && !p.amount.includes('Robux') && !p.amount.includes('V-Bucks') && !p.amount.includes('Coins') && !p.amount.includes('Points'));
  }
};

const CartModel = new Cart();
const UserModel = new User();
const OrderStoreModel = new OrderStore();
