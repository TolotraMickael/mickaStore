// @ts-nocheck

/**
 * MODEL - Gestion des données
 */
const Storage = {
  save() {
    try {
      localStorage.setItem("mickastore_user", JSON.stringify(UserModel));
      localStorage.setItem("mickastore_cart", JSON.stringify(CartModel.items));
      localStorage.setItem(
        "mickastore_orders",
        JSON.stringify(OrderStoreModel.orders),
      );
    } catch (e) {
      console.warn("Storage save failed", e);
    }
  },
  load() {
    try {
      const user = localStorage.getItem("mickastore_user");
      if (user) {
        const parsed = JSON.parse(user);
        UserModel.balanceAr = parsed.balanceAr || 0;
        UserModel.diamonds = parsed.diamonds || 0;
        UserModel.uids = parsed.uids || { freefire: "", pubg: "", mlbb: "" };
        UserModel.nicknames = parsed.nicknames || {
          freefire: "",
          pubg: "",
          mlbb: "",
        };
      }
      const cart = localStorage.getItem("mickastore_cart");
      if (cart) {
        CartModel.items = JSON.parse(cart) || [];
      }
      const orders = localStorage.getItem("mickastore_orders");
      if (orders) {
        OrderStoreModel.orders = JSON.parse(orders) || [];
      }
    } catch (e) {
      console.warn("Storage load failed", e);
    }
  },
};

const GameModel = {
  games: [],
  currentGame: null,
  currentService: "topup",

  init() {
    this.games = [
      {
        id: "freefire",
        name: "Free Fire",
        image: "./images/games/freefire.png",
        coverImage: "./images/games/freefire-bg.png",
        currency: "Diamonds",
        type: "mobile",
        description:
          "Rechargez vos diamants Free Fire instantanément avec votre UID.",
        products: [
          {
            id: "ff-100",
            gameId: "freefire",
            amount: "100 Diamonds",
            price: 5000,
            badge: "CHEAPEST",
          },
          {
            id: "ff-210",
            gameId: "freefire",
            amount: "210 Diamonds",
            price: 10000,
          },
          {
            id: "ff-530",
            gameId: "freefire",
            amount: "530 Diamonds",
            price: 25000,
            badge: "POPULAIRE",
          },
          {
            id: "ff-1080",
            gameId: "freefire",
            amount: "1080 Diamonds",
            price: 50000,
            badge: "HOT",
          },
        ],
      },
      {
        id: "pubg",
        name: "PUBG Mobile",
        image: "./images/games/pubg.png",
        coverImage: "./images/games/pubg-bg.png",
        currency: "UC",
        type: "mobile",
        description:
          "Achetez vos UC PUBG Mobile au meilleur prix instantanément.",
        products: [
          { id: "pubg-60", gameId: "pubg", amount: "60 UC", price: 6000 },
          {
            id: "pubg-325",
            gameId: "pubg",
            amount: "325 UC",
            price: 30000,
            badge: "POPULAIRE",
          },
          {
            id: "pubg-660",
            gameId: "pubg",
            amount: "660 UC",
            price: 60000,
            badge: "BEST",
          },
        ],
      },
      {
        id: "mlbb",
        name: "Mobile Legends",
        image: "./images/games/mlbb.png",
        coverImage: "./images/games/mlbb-bg.png",
        currency: "Diamonds",
        type: "mobile",
        description:
          "Recharge rapide de vos diamants Mobile Legends Bang Bang.",
        products: [
          { id: "mlbb-86", gameId: "mlbb", amount: "86 Diamonds", price: 9000 },
          {
            id: "mlbb-172",
            gameId: "mlbb",
            amount: "172 Diamonds",
            price: 18000,
          },
          {
            id: "mlbb-257",
            gameId: "mlbb",
            amount: "257 Diamonds",
            price: 25000,
            badge: "POPULAIRE",
          },
          {
            id: "mlbb-706",
            gameId: "mlbb",
            amount: "706 Diamonds",
            price: 65000,
            badge: "HOT",
          },
        ],
      },
    ];
  },

  getFilteredGames(query = "", filter = "all") {
    let games = this.games;
    if (filter !== "all") {
      games = games.filter((g) => g.type === filter);
    }
    if (query) {
      games = games.filter((g) =>
        g.name.toLowerCase().includes(query.toLowerCase()),
      );
    }
    return games;
  },

  setGame(gameId) {
    this.currentGame = this.games.find((g) => g.id === gameId) || null;
  },

  setService(service) {
    this.currentService = service;
  },
};

const PlayerLookupModel = {
  knownPlayers: {
    freefire: {
      2858679068: "G2 KUROKO",
      12345678: "MICKA FF",
    },
    pubg: {
      5123456789: "PUBG SNIPER",
    },
    mlbb: {
      987654321: "MLBB LEGEND",
    },
  },
  fallbackNames: [
    "SHADOW HUNTER",
    "DARK NINJA",
    "NOVA PREDATOR",
    "PHANTOM WOLF",
    "IRON FALCON",
    "NIGHT REAPER",
  ],
  getNickname(gameId, uid) {
    const cleanUid = (uid || "").trim();
    if (!cleanUid) return "";
    const known = this.knownPlayers[gameId]?.[cleanUid];
    if (known) return known;
    let hash = 0;
    for (let i = 0; i < cleanUid.length; i++) {
      hash = (hash * 31 + cleanUid.charCodeAt(i)) >>> 0;
    }
    return `${this.fallbackNames[hash % this.fallbackNames.length]} ${cleanUid.slice(-3)}`;
  },
};

const AuthModel = {
  currentUser: null,
  users: [],
  init() {
    try {
      const users = localStorage.getItem("mickastore_users");
      if (users) this.users = JSON.parse(users) || [];
      const current = localStorage.getItem("mickastore_current_user");
      if (current) this.currentUser = JSON.parse(current);
    } catch (e) {
      this.users = [];
      this.currentUser = null;
    }
    this.users = this.users.map((u) => ({ ...u, role: u.role || "client" }));
    if (!this.users.some((u) => u.role === "admin")) {
      this.users.push({
        id: "U-ADMIN",
        name: "Administrateur MickaStore",
        email: "admin@mickastore.mg",
        password: "admin123",
        provider: "local",
        role: "admin",
        balance_ar: 0,
        avatar: "",
        createdAt: Date.now(),
      });
      this.saveUsers();
    }
  },
  saveUsers() {
    try {
      localStorage.setItem("mickastore_users", JSON.stringify(this.users));
    } catch (e) {}
  },
  saveCurrent() {
    try {
      if (this.currentUser) {
        localStorage.setItem(
          "mickastore_current_user",
          JSON.stringify(this.currentUser),
        );
      } else {
        localStorage.removeItem("mickastore_current_user");
      }
    } catch (e) {}
  },
  register({ name, email, password, provider = "local" }) {
    email = (email || "").toLowerCase().trim();
    if (!email) throw new Error("Email requis");
    if (this.users.find((u) => u.email === email))
      throw new Error("Cet email est déjà utilisé");
    const user = {
      id: "U-" + Date.now(),
      name: name || email.split("@")[0],
      email,
      password: provider === "local" ? password : null,
      provider,
      role: "client",
      balance_ar: 0,
      avatar:
        "https://ui-avatars.com/api/?name=" +
        encodeURIComponent(name || email) +
        "&background=0095F6&color=fff",
      createdAt: Date.now(),
    };
    this.users.push(user);
    this.saveUsers();
    this.login(user);
    return user;
  },
  login(userOrCreds) {
    if (
      userOrCreds &&
      userOrCreds.email &&
      !userOrCreds.password &&
      userOrCreds.provider
    ) {
      this.currentUser = userOrCreds;
    } else {
      const email = (userOrCreds.email || "").toLowerCase().trim();
      const user = this.users.find(
        (u) => u.email === email && u.password === userOrCreds.password,
      );
      if (!user) throw new Error("Email ou mot de passe incorrect");
      this.currentUser = user;
    }
    this.saveCurrent();
    UserModel.applyUser(this.currentUser);
    Storage.save();
    return this.currentUser;
  },
  loginWithGoogle() {
    const email = prompt("Entrez votre email Google");
    if (!email) return null;
    email = email.toLowerCase().trim();
    let user = this.users.find(
      (u) => u.email === email && u.provider === "google",
    );
    if (!user) {
      const name =
        prompt("Nom affiché", email.split("@")[0]) || email.split("@")[0];
      user = this.register({ name, email, provider: "google" });
    } else {
      this.login(user);
    }
    return user;
  },
  logout() {
    this.currentUser = null;
    this.saveCurrent();
  },
  deleteAccount() {
    if (!this.currentUser) return;
    const email = this.currentUser.email;
    this.users = this.users.filter((u) => u.email !== email);
    this.saveUsers();
    this.currentUser = null;
    this.saveCurrent();
  },
};

const UserModel = {
  balanceAr: 0,
  diamonds: 15,
  uids: { freefire: "Ex: 12345678", pubg: "", mlbb: "" },
  nicknames: { freefire: "", pubg: "", mlbb: "" },
  name: "Tolotra Michaël",
  email: "",
  avatar: "",

  applyUser(user) {
    if (!user) return;
    this.name = user.name || this.name;
    this.email = user.email || this.email;
    this.avatar = user.avatar || this.avatar;
  },

  getGameId(gameId) {
    return this.uids[gameId] || "";
  },

  getGameld(gameId) {
    return this.getGameId(gameId);
  },

  getGameNickname(gameId) {
    return this.nicknames[gameId] || "";
  },

  setGameNickname(gameId, nickname) {
    this.nicknames[gameId] = (nickname || "").trim();
    Storage.save();
  },

  setGameId(gameId, uid) {
    if (!this.uids[gameId]) this.uids[gameId] = "";
    const nextUid = (uid || "").trim();
    if (this.uids[gameId] !== nextUid) this.nicknames[gameId] = "";
    this.uids[gameId] = nextUid;
    Storage.save();
  },

  addBalance(amount) {
    if (!amount || amount <= 0) return;
    this.balanceAr += Number(amount);
    Storage.save();
  },

  logout() {
    this.balanceAr = 0;
    this.diamonds = 0;
    this.uids = { freefire: "", pubg: "", mlbb: "" };
    this.nicknames = { freefire: "", pubg: "", mlbb: "" };
    this.name = "Tolotra Michaël";
    this.email = "";
    this.avatar = "";
    CartModel.clear();
    OrderStoreModel.orders = [];
    try {
      localStorage.removeItem("mickastore_user");
      localStorage.removeItem("mickastore_cart");
      localStorage.removeItem("mickastore_orders");
    } catch (e) {}
  },
};

const CartModel = {
  items: [],
  get total() {
    return this.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
  },
  get count() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },
  get accountItems() {
    return this.items.filter((item) => item.kind === "account");
  },
  get hasAccounts() {
    return this.items.some((item) => item.kind === "account");
  },
  addAccount(account, userId) {
    if (!account) return;
    const existing = this.items.find(
      (item) => item.kind === "account" && item.accountId === account.id,
    );
    if (existing) return;
    this.items.push({
      kind: "account",
      productId: "account-" + account.id,
      accountId: account.id,
      productName: account.title,
      title: account.title,
      gameId: account.game_type,
      gameType: account.game_type,
      price: Number(account.price_ar || 0),
      quantity: 1,
      uid: "",
      nickname: "",
      reservedBy: userId,
      reservedUntil: account.reserved_until,
    });
    Storage.save();
  },
  addItem(product, uid, nickname = "") {
    const existing = this.items.find(
      (item) => item.productId === product.id && item.uid === uid,
    );
    if (existing) {
      existing.quantity++;
      if (nickname) existing.nickname = nickname;
    } else {
      this.items.push({
        productId: product.id,
        gameId: product.gameId,
        productName: product.amount,
        price: product.price,
        quantity: 1,
        uid: uid,
        nickname: nickname,
      });
    }
    Storage.save();
  },
  removeItem(productId) {
    const removed = this.items.find((item) => item.productId === productId);
    this.items = this.items.filter((item) => item.productId !== productId);
    if (
      removed?.kind === "account" &&
      typeof AccountStoreModel !== "undefined"
    ) {
      AccountStoreModel.release(removed.accountId, removed.reservedBy);
    }
    Storage.save();
  },

  removeAccountSilently(accountId) {
    this.items = this.items.filter(
      (item) => !(item.kind === "account" && item.accountId === accountId),
    );
    Storage.save();
  },

  removeltem(productId) {
    this.removeItem(productId);
    Storage.save();
  },
  updateQuantity(productId, delta) {
    const item = this.items.find((i) => i.productId === productId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    Storage.save();
  },
  clear() {
    if (typeof AccountStoreModel !== "undefined") {
      this.items
        .filter((item) => item.kind === "account")
        .forEach((item) =>
          AccountStoreModel.release(item.accountId, item.reservedBy),
        );
    }
    this.items = [];
    Storage.save();
  },
};

class Order {
  constructor(
    id,
    gameId,
    productName,
    productId,
    quantity,
    total,
    uid,
    status,
  ) {
    this.id = id;
    this.gameId = gameId;
    this.productName = productName;
    this.productId = productId;
    this.quantity = quantity;
    this.total = total;
    this.uid = uid;
    this.status = status;
  }
}

const OrderStoreModel = {
  orders: [],
  addOrder(order) {
    this.orders.unshift(order);
    Storage.save();
  },
  updateStatus(orderId, status) {
    const order = this.orders.find((o) => o.id === orderId);
    if (order) {
      order.status = status;
      Storage.save();
    }
  },
};

console.log("Model loaded");
