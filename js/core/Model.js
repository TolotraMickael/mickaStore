// @ts-nocheck

/**
 * MODEL - Gestion des données
 */
export const Storage = {
  save() {
    try {
      localStorage.setItem("mickastore_user", JSON.stringify(UserModel));
      localStorage.setItem("mickastore_cart", JSON.stringify(CartModel.items));
      if (
        !window.MICKASTORE_CONFIG ||
        window.MICKASTORE_CONFIG.requireBackend !== true
      ) {
        localStorage.setItem(
          "mickastore_orders",
          JSON.stringify(OrderStoreModel.orders),
        );
      }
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

export const GameModel = {
  games: [],
  currentGame: null,
  currentService: "topup",
  backendActive: false,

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

  async hydrateBackendCatalog() {
    if (
      typeof MickaBackend === "undefined" ||
      typeof MickaBackend.isConfigured !== "function" ||
      !MickaBackend.isConfigured()
    ) {
      return this.games;
    }

    try {
      const games = await MickaBackend.query("games", (query) =>
        query
          .select(
            "id,name,image,cover_image,currency,type,description,sort_order",
          )
          .eq("active", true)
          .order("sort_order", { ascending: true }),
      );
      if (!Array.isArray(games) || !games.length) return this.games;

      const products = await MickaBackend.query("products", (query) =>
        query
          .select("id,game_id,amount,price_ar,badge,sort_order")
          .eq("active", true)
          .order("sort_order", { ascending: true }),
      );

      const gamesById = new Map(
        games.map((game) => [
          game.id,
          {
            id: game.id,
            name: game.name,
            image: game.image || "",
            coverImage: game.cover_image || game.image || "",
            currency: game.currency || "",
            type: game.type || "mobile",
            description: game.description || "",
            products: [],
          },
        ]),
      );

      (products || []).forEach((product) => {
        const game = gamesById.get(product.game_id);
        if (!game) return;
        game.products.push({
          id: product.id,
          gameId: product.game_id,
          amount: product.amount,
          price: Number(product.price_ar) || 0,
          badge: product.badge || null,
        });
      });

      const mappedGames = Array.from(gamesById.values()).filter(
        (game) => game.products.length,
      );
      if (!mappedGames.length) return this.games;

      this.games = mappedGames;
      this.backendActive = true;
      this.currentGame =
        this.games.find((game) => game.id === this.currentGame?.id) || null;
      return this.games;
    } catch (error) {
      console.warn("Catalogue Supabase indisponible, fallback local", error);
      this.backendActive = false;
      return this.games;
    }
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

export const PlayerLookupModel = {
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

export const AuthModel = {
  currentUser: null,
  users: [],
  backendActive: false,

  isBackendEnabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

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
    const withoutLegacyAdmin = this.users.filter(
      (u) => !(u.role === "admin" && u.provider === "local"),
    );
    if (withoutLegacyAdmin.length !== this.users.length) {
      this.users = withoutLegacyAdmin;
      this.saveUsers();
    }
    try {
      localStorage.removeItem("mickastore_admin_session");
    } catch (e) {}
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

  setCurrentUser(user) {
    this.currentUser = user;
    this.saveCurrent();
    UserModel.applyUser(this.currentUser);
    Storage.save();
    return this.currentUser;
  },

  mapBackendUser(authUser, profile) {
    const metadata = authUser?.user_metadata || {};
    const email = profile?.email || authUser?.email || "";
    const name =
      profile?.name ||
      metadata.full_name ||
      metadata.name ||
      email.split("@")[0] ||
      "Utilisateur";
    const avatar =
      profile?.avatar_url ||
      metadata.avatar_url ||
      "https://ui-avatars.com/api/?name=" +
        encodeURIComponent(name) +
        "&background=0095F6&color=fff";
    return {
      id: profile?.id || authUser?.id,
      name,
      email,
      provider: profile?.provider || metadata.provider || "local",
      role: profile?.role || "client",
      balance_ar: Number(profile?.balance_ar || 0),
      avatar,
      createdAt: profile?.created_at
        ? new Date(profile.created_at).getTime()
        : Date.now(),
    };
  },

  translateBackendError(error) {
    const message = String(error?.message || "");
    const lower = message.toLowerCase();
    if (lower.includes("invalid login credentials")) {
      return "Email ou mot de passe incorrect.";
    }
    if (lower.includes("email not confirmed")) {
      return "Confirmez votre adresse email avant de vous connecter.";
    }
    if (lower.includes("already registered")) {
      return "Cet email est déjà utilisé.";
    }
    if (lower.includes("password should be")) {
      return "Le mot de passe doit contenir au moins 6 caractères.";
    }
    if (lower.includes("invalid email")) {
      return "Adresse email invalide.";
    }
    return message || "Authentification Supabase impossible.";
  },

  async hydrateBackendSession() {
    if (!this.isBackendEnabled()) return this.currentUser;
    this.backendActive = true;
    try {
      const session = await MickaBackend.getSession();
      if (!session) {
        this.currentUser = null;
        this.saveCurrent();
        return null;
      }
      let profile = null;
      try {
        profile = await MickaBackend.getProfile();
      } catch (error) {
        console.warn("Profil Supabase indisponible", error);
      }
      return this.setCurrentUser(this.mapBackendUser(session.user, profile));
    } catch (error) {
      console.warn("Session Supabase indisponible, fallback local", error);
      this.backendActive = false;
      return this.currentUser;
    }
  },

  async register({ name, email, password, provider = "local" }) {
    email = (email || "").toLowerCase().trim();
    if (!email) throw new Error("Email requis");

    if (this.isBackendEnabled() && provider === "local") {
      try {
        const data = await MickaBackend.signUp(email, password, name);
        if (!data.session) {
          const error = new Error(
            "Compte créé. Vérifiez votre email pour confirmer l'inscription, puis connectez-vous.",
          );
          error.code = "email_confirmation_required";
          throw error;
        }
        let profile = null;
        try {
          profile = await MickaBackend.getProfile();
        } catch (profileError) {
          console.warn("Profil Supabase indisponible", profileError);
        }
        this.backendActive = true;
        return this.setCurrentUser(
          this.mapBackendUser(data.user, profile),
        );
      } catch (error) {
        if (error.code === "email_confirmation_required") throw error;
        throw new Error(this.translateBackendError(error));
      }
    }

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
    return this.setCurrentUser(user);
  },

  async login(userOrCreds) {
    const email = (userOrCreds?.email || "").toLowerCase().trim();
    if (
      this.isBackendEnabled() &&
      email &&
      !userOrCreds.provider
    ) {
      try {
        const data = await MickaBackend.signInWithPassword(
          email,
          userOrCreds.password,
        );
        let profile = null;
        try {
          profile = await MickaBackend.getProfile();
        } catch (profileError) {
          console.warn("Profil Supabase indisponible", profileError);
        }
        this.backendActive = true;
        return this.setCurrentUser(
          this.mapBackendUser(data.user, profile),
        );
      } catch (error) {
        throw new Error(this.translateBackendError(error));
      }
    }

    if (userOrCreds && userOrCreds.email && !userOrCreds.password && userOrCreds.provider) {
      return this.setCurrentUser(userOrCreds);
    }

    const user = this.users.find(
      (u) => u.email === email && u.password === userOrCreds.password,
    );
    if (!user) throw new Error("Email ou mot de passe incorrect");
    return this.setCurrentUser(user);
  },

  async loginWithGoogle() {
    if (this.isBackendEnabled()) {
      const settings = await MickaBackend.getAuthSettings();
      if (!settings?.external?.google) {
        throw new Error(
          "La connexion Google n'est pas encore activée. Utilisez l'email et le mot de passe.",
        );
      }
      await MickaBackend.signInWithGoogle();
      return null;
    }

    const ask = (options) =>
      typeof MickaDialog !== "undefined"
        ? MickaDialog.prompt(options)
        : Promise.resolve(
            window.prompt(
              options.message || options.title || "",
              options.value || "",
            ),
          );

    let googleEmail = await ask({
      title: "Connexion Google",
      message: "Entrez votre email Google.",
      placeholder: "vous@gmail.com",
      inputType: "email",
      confirmText: "Continuer",
      required: true,
      validate: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
          ? ""
          : "Adresse email invalide.",
    });
    if (!googleEmail) return null;
    googleEmail = googleEmail.toLowerCase().trim();

    let user = this.users.find(
      (u) => u.email === googleEmail && u.provider === "google",
    );
    if (!user) {
      const name = await ask({
        title: "Nom affiché",
        message: "Comment souhaitez-vous apparaître sur MickaStore ?",
        value: googleEmail.split("@")[0],
        confirmText: "Créer mon compte",
      });
      user = await this.register({
        name: (name || "").trim() || googleEmail.split("@")[0],
        email: googleEmail,
        provider: "google",
      });
    } else {
      this.setCurrentUser(user);
    }
    return user;
  },

  async logout() {
    if (this.isBackendEnabled()) {
      try {
        await MickaBackend.signOut();
      } catch (error) {
        console.warn("Déconnexion Supabase impossible", error);
      }
    }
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

export const UserModel = {
  id: "",
  balanceAr: 0,
  diamonds: 15,
  uids: { freefire: "", pubg: "", mlbb: "" },
  nicknames: { freefire: "", pubg: "", mlbb: "" },
  name: "Tolotra Michaël",
  email: "",
  avatar: "",

  applyUser(user) {
    if (!user) return;
    this.id = user.id || this.id;
    this.name = user.name || this.name;
    this.email = user.email || this.email;
    this.avatar = user.avatar || this.avatar;
    if (user.balance_ar !== undefined && user.balance_ar !== null) {
      this.balanceAr = Number(user.balance_ar) || 0;
    }
  },

  async hydrateBackendPlayerProfiles() {
    if (
      !this.id ||
      typeof MickaBackend === "undefined" ||
      typeof MickaBackend.isConfigured !== "function" ||
      !MickaBackend.isConfigured()
    ) {
      return this.uids;
    }

    try {
      const data = await MickaBackend.query("player_profiles", (query) =>
        query
          .select("game_id,uid,nickname")
          .eq("user_id", this.id),
      );
      (data || []).forEach((row) => {
        if (!row || !row.game_id) return;
        this.uids[row.game_id] = row.uid || "";
        this.nicknames[row.game_id] = row.nickname || "";
      });
      Storage.save();
    } catch (error) {
      console.warn("Profils joueur Supabase indisponibles", error);
    }
    return this.uids;
  },

  async persistBackendPlayerProfile(gameId) {
    if (
      !this.id ||
      !gameId ||
      typeof MickaBackend === "undefined" ||
      typeof MickaBackend.isConfigured !== "function" ||
      !MickaBackend.isConfigured()
    ) {
      return;
    }

    try {
      await MickaBackend.query("player_profiles", (query) =>
        query.upsert(
          {
            user_id: this.id,
            game_id: gameId,
            uid: this.uids[gameId] || "",
            nickname: this.nicknames[gameId] || "",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,game_id" },
        ),
      );
    } catch (error) {
      console.warn("Profil joueur Supabase non enregistré", error);
    }
  },

  getGameId(gameId) {
    return this.uids[gameId] || "";
  },

  getGameNickname(gameId) {
    return this.nicknames[gameId] || "";
  },

  setGameNickname(gameId, nickname) {
    this.nicknames[gameId] = (nickname || "").trim();
    Storage.save();
    this.persistBackendPlayerProfile(gameId);
  },

  setGameId(gameId, uid) {
    if (!this.uids[gameId]) this.uids[gameId] = "";
    const nextUid = (uid || "").trim();
    if (this.uids[gameId] !== nextUid) this.nicknames[gameId] = "";
    this.uids[gameId] = nextUid;
    Storage.save();
    this.persistBackendPlayerProfile(gameId);
  },

  addBalance(amount) {
    if (!amount || amount <= 0) return;
    this.balanceAr += Number(amount);
    Storage.save();
  },

  async hydrateBackendBalance() {
    if (
      !this.id ||
      typeof MickaBackend === "undefined" ||
      typeof MickaBackend.isConfigured !== "function" ||
      !MickaBackend.isConfigured()
    ) {
      return this.balanceAr;
    }
    try {
      const profile = await MickaBackend.getProfile();
      if (
        profile &&
        profile.balance_ar !== undefined &&
        profile.balance_ar !== null
      ) {
        this.balanceAr = Number(profile.balance_ar) || 0;
      }
    } catch (error) {
      console.warn("Solde Supabase indisponible", error);
    }
    return this.balanceAr;
  },

  logout() {
    this.id = "";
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

export const CartModel = {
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

export class Order {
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

export const OrderStoreModel = {
  orders: [],

  backendEnabled() {
    return Boolean(
      typeof MickaBackend !== "undefined" &&
        typeof MickaBackend.isConfigured === "function" &&
        MickaBackend.isConfigured() &&
        typeof window !== "undefined" &&
        window.MICKASTORE_CONFIG &&
        window.MICKASTORE_CONFIG.requireBackend === true,
    );
  },

  addOrder(order) {
    if (this.backendEnabled()) return null;
    this.orders.unshift(order);
    Storage.save();
    return order;
  },

  updateStatus(orderId, status) {
    if (this.backendEnabled()) return;
    const order = this.orders.find((o) => o.id === orderId);
    if (order) {
      order.status = status;
      Storage.save();
    }
  },

  async hydrateBackendOrders() {
    const user =
      typeof AuthModel !== "undefined" ? AuthModel.currentUser : null;
    if (!this.backendEnabled() || !user) return false;
    const rows = await MickaBackend.query("orders", (query) =>
      query
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200),
    );
    if (!Array.isArray(rows)) return false;
    this.orders = rows.map((row) => ({
      id: row.id,
      gameId: row.game_id,
      productName: row.product_name,
      productId: row.product_id,
      quantity: Number(row.quantity) || 1,
      total: Number(row.total_ar) || 0,
      uid: row.uid || "",
      status: row.status === "paye" ? "completed" : row.status,
      created_at: row.created_at,
    }));
    return true;
  },
};

console.log("Model loaded");

globalThis.Storage = Storage;
globalThis.GameModel = GameModel;
globalThis.PlayerLookupModel = PlayerLookupModel;
globalThis.AuthModel = AuthModel;
globalThis.UserModel = UserModel;
globalThis.CartModel = CartModel;
globalThis.Order = Order;
globalThis.OrderStoreModel = OrderStoreModel;
