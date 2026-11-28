// @ts-nocheck

/**
 * STORE MODEL - Plaque tournante / Vente de comptes
 * Persistance localStorage (prototype front-end).
 */

export const RESERVATION_MINUTES = 15;
export const ADMIN_SMS_PHONE = "034 80 970 30";
export const ADMIN_USER_ID = "U-ADMIN";
export const PAYMENT_OPERATORS = {
  Yas: {
    label: "Yas (Telma Money)",
    number: "034 80 970 30",
    holder: "Tolotra Michaël",
    image: "./images/operators/mvola.png",
  },
  Airtel: {
    label: "Airtel Money",
    number: "033 36 665 25",
    holder: "Miora Marinah",
    image: "./images/operators/airtel.png",
  },
  Orange: {
    label: "Orange Money",
    number: "032 65 290 99",
    holder: "Tolotra Michaël",
    image: "./images/operators/orange.png",
  },
};

export function whatsappLink(message) {
  const config =
    typeof window !== "undefined" && window.MICKASTORE_CONFIG
      ? window.MICKASTORE_CONFIG
      : {};
  const digits = String(config.whatsappPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  const phone = digits.startsWith("261")
    ? digits
    : `261${digits.replace(/^0/, "")}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function storeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function storeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn("localStorage write failed", key, e);
    return false;
  }
}

export function gameCoverFor(gameType) {
  return String(gameType || "")
    .toLowerCase()
    .includes("pubg")
    ? "./images/games/pubg.png"
    : "./images/games/freefire.png";
}

export function storeUid(prefix) {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

export function formatAr(value) {
  return Number(value || 0).toLocaleString("fr-FR") + " Ar";
}

export function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDate(ts) {
  if (!ts) return "-";
  return new Date(ts).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusLabelFor(status) {
  return (
    {
      en_attente: "En attente de modération",
      en_ligne: "En ligne",
      reserve: "Réservé / En validation",
      vendu: "Vendu",
      rejete: "Refusé",
    }[status] || status
  );
}

export const ImageUtil = {
  compress(file, maxDim = 1200, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Fichier manquant"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Image invalide"));
        img.onload = () => {
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  dataUrlToBlob(dataUrl) {
    const [header, encoded] = String(dataUrl).split(",");
    const mime = header?.match(/^data:(image\/[^;]+);base64$/)?.[1] || "image/jpeg";
    const binary = atob(encoded || "");
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  },
};

export const LocalSecrets = {
  KEY: "mickastore_demo_secrets",
  memory: {},

  storage() {
    try {
      return window.sessionStorage || null;
    } catch (error) {
      return null;
    }
  },

  load() {
    const store = this.storage();
    if (!store) return this.memory;
    try {
      const parsed = JSON.parse(store.getItem(this.KEY) || "{}");
      this.memory = parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      this.memory = {};
    }
    return this.memory;
  },

  save() {
    const store = this.storage();
    if (!store) return false;
    try {
      store.setItem(this.KEY, JSON.stringify(this.memory));
      return true;
    } catch (error) {
      console.warn("Secrets de démonstration non persistés", error);
      return false;
    }
  },

  remember(accountId, data) {
    this.load();
    const fields = [
      "login_method",
      "account_email",
      "account_password",
      "recovery_email",
      "backup_email",
    ];
    const secrets = {};
    fields.forEach((field) => {
      if (data[field]) secrets[field] = data[field];
    });
    if (Object.keys(secrets).length === 0) return;
    this.memory[accountId] = secrets;
    this.save();
  },

  get(accountId) {
    this.load();
    return this.memory[accountId] || null;
  },

  forget(accountId) {
    this.load();
    delete this.memory[accountId];
    this.save();
  },
};

export const AccountStoreModel = {
  KEY: "mickastore_game_accounts",
  accounts: [],
  seeded: false,

  backendEnabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

  load() {
    const data = storeRead(this.KEY, null);
    if (!Array.isArray(data) || data.length === 0) {
      if (this.backendEnabled()) {
        this.accounts = [];
        return;
      }
      this.accounts = this.demoAccounts();
      this.save();
      return;
    }
    this.accounts = data.map((account) => {
      const secrets = LocalSecrets.get(account.id);
      return secrets ? { ...account, ...secrets } : account;
    });
    this.save();
  },

  save() {
    const publicAccounts = this.accounts.map((account) => {
      const sanitized = { ...account };
      [
        "login_method",
        "account_email",
        "account_password",
        "recovery_email",
        "backup_email",
      ].forEach((field) => delete sanitized[field]);
      return sanitized;
    });
    return storeWrite(this.KEY, publicAccounts);
  },

  demoAccounts() {
    const now = Date.now();
    return [
      {
        id: "ACC-DEMO-FF1",
        vender_id: "U-SELLER-TAHIRY",
        seller_name: "Tahiry Rakoto",
        seller_phone: "034 12 345 67",
        game_type: "Free Fire",
        title: "Compte Free Fire — Niveau 65, skins rares",
        description:
          "Compte personnel très bien entretenu. Niveau 65, plusieurs sets légendaires, pets évolués et armes exclusives. Aucune sanction, aucun bannissement. Connexion Facebook principale.",
        price_ar: 85000,
        status: "en_ligne",
        images_proof: [
          "./images/games/freefire.png",
          "./images/games/freefire-bg.png",
        ],
        created_at: now - 1000 * 60 * 60 * 26,
      },
      {
        id: "ACC-DEMO-FF2",
        vender_id: "U-SELLER-MIORA",
        seller_name: "Miora Marinah",
        seller_phone: "033 44 556 77",
        game_type: "Free Fire",
        title: "Compte FF — Collection complète saison 2023",
        description:
          "Collection de saisons complètes, plus de 120 skins d'armes, 45 tenues. Compte lié à Google, email de récupération inclus. Prêt pour transfert immédiat après validation.",
        price_ar: 150000,
        status: "en_ligne",
        images_proof: ["./images/games/freefire-bg.png"],
        created_at: now - 1000 * 60 * 60 * 48,
      },
      {
        id: "ACC-DEMO-PUBG1",
        vender_id: "U-SELLER-JOHAN",
        seller_name: "Johan Razafy",
        seller_phone: "032 98 765 43",
        game_type: "PUBG",
        title: "Compte PUBG Mobile — Conqueror + Mythic",
        description:
          "Compte Conqueror saison passée, tenue Mythic complète, M416 Glacier niveau 4. Connexion VK. Toutes les informations de récupération sont disponibles.",
        price_ar: 120000,
        status: "en_ligne",
        images_proof: ["./images/games/pubg.png", "./images/games/pubg-bg.png"],
        created_at: now - 1000 * 60 * 60 * 10,
      },
      {
        id: "ACC-DEMO-PUBG2",
        vender_id: "U-SELLER-JOHAN",
        seller_name: "Johan Razafy",
        seller_phone: "032 98 765 43",
        game_type: "PUBG",
        title: "Compte PUBG — Pack UC + skins premium",
        description:
          "Compte de niveau 42 avec 660 UC restants, plusieurs skins premium et passe de combat acheté. Idéal pour démarrer. Connexion Google.",
        price_ar: 45000,
        status: "en_ligne",
        images_proof: ["./images/games/pubg.png"],
        created_at: now - 1000 * 60 * 60 * 72,
      },
      {
        id: "ACC-DEMO-FF3",
        vender_id: "U-SELLER-TAHIRY",
        seller_name: "Tahiry Rakoto",
        seller_phone: "034 12 345 67",
        game_type: "Free Fire",
        title: "Compte Free Fire — Niveau 48 débutant",
        description:
          "Compte propre, niveau 48, quelques skins simples. Parfait pour repartir sur une base saine. Connexion Facebook.",
        price_ar: 25000,
        status: "en_attente",
        images_proof: ["./images/games/freefire.png"],
        created_at: now - 1000 * 60 * 30,
      },
    ];
  },

  all() {
    return [...this.accounts];
  },

  online() {
    return this.accounts.filter((a) => a.status === "en_ligne");
  },

  find(id) {
    return this.accounts.find((a) => a.id === id) || null;
  },

  forSeller(userId) {
    return this.accounts.filter((a) => a.vender_id === userId);
  },

  pendingModeration() {
    return this.accounts.filter((a) => a.status === "en_attente");
  },

  add(data, seller) {
    const account = {
      id: storeUid("ACC"),
      vender_id: seller?.id || "U-ANONYME",
      seller_name: seller?.name || "Vendeur",
      seller_phone: data.seller_phone || "",
      game_type: data.game_type,
      title: data.title,
      description: data.description,
      price_ar: Number(data.price_ar || 0),
      status: "en_attente",
      images_proof: Array.isArray(data.images_proof)
        ? data.images_proof.slice(0, 50)
        : [],
      login_method: data.login_method || "",
      account_email: data.account_email || "",
      account_password: data.account_password || "",
      recovery_email: data.recovery_email || "",
      backup_email: data.backup_email || "",
      created_at: Date.now(),
    };
    LocalSecrets.remember(account.id, data);
    this.accounts.unshift(account);
    if (!this.save()) {
      this.accounts.shift();
      throw new Error(
        "Stockage local plein — réduisez le nombre ou la taille des images.",
      );
    }
    return account;
  },

  publish(id) {
    const account = this.find(id);
    if (!account) return null;
    account.status = "en_ligne";
    account.published_at = Date.now();
    delete account.reserved_by;
    delete account.reserved_until;
    delete account.awaiting_validation;
    this.save();
    return account;
  },

  refuse(id, reason = "") {
    const account = this.find(id);
    if (!account) return null;
    account.status = "rejete";
    account.rejection_reason = reason;
    this.save();
    return account;
  },

  reserve(id, userId) {
    const account = this.find(id);
    if (!account || account.status !== "en_ligne") return null;
    account.status = "reserve";
    account.reserved_by = userId;
    account.reserved_until = Date.now() + RESERVATION_MINUTES * 60 * 1000;
    account.awaiting_validation = false;
    this.save();
    return account;
  },

  release(id, userId) {
    const account = this.find(id);
    if (!account || account.status !== "reserve") return null;
    if (account.awaiting_validation) return null;
    if (userId && account.reserved_by && account.reserved_by !== userId)
      return null;
    account.status = "en_ligne";
    delete account.reserved_by;
    delete account.reserved_until;
    this.save();
    this.releaseBackend(id);
    return account;
  },

  markAwaitingValidation(id, buyerId) {
    const account = this.find(id);
    if (!account) return null;
    account.status = "reserve";
    account.reserved_by = buyerId;
    account.awaiting_validation = true;
    account.reserved_until = null;
    this.save();
    return account;
  },

  markSold(id) {
    const account = this.find(id);
    if (!account) return null;
    account.status = "vendu";
    account.sold_at = Date.now();
    delete account.reserved_until;
    this.save();
    return account;
  },

  reopen(id) {
    const account = this.find(id);
    if (!account) return null;
    account.status = "en_ligne";
    delete account.reserved_by;
    delete account.reserved_until;
    delete account.awaiting_validation;
    this.save();
    return account;
  },

  expireReservations() {
    const now = Date.now();
    const expired = [];
    this.accounts.forEach((account) => {
      if (
        account.status === "reserve" &&
        !account.awaiting_validation &&
        account.reserved_until &&
        now > account.reserved_until
      ) {
        account.status = "en_ligne";
        delete account.reserved_by;
        delete account.reserved_until;
        expired.push(account.id);
      }
    });
    if (expired.length) this.save();
    return expired;
  },

  fromBackendRow(row) {
    const proofs = Array.isArray(row?.account_proofs)
      ? [...row.account_proofs]
      : [];
    return {
      _backend: true,
      id: row.id,
      seller_id: row.seller_id,
      vender_id: row.seller_id,
      seller_name: row.seller_name || "",
      seller_phone: row.seller_phone || "",
      game_type: row.game_type || "",
      title: row.title || "",
      description: row.description || "",
      price_ar: Number(row.price_ar || 0),
      status: row.status || "en_attente",
      rejection_reason: row.rejection_reason || "",
      reserved_by: row.reserved_by || null,
      reserved_until: row.reserved_until
        ? Date.parse(row.reserved_until)
        : null,
      awaiting_validation: Boolean(row.awaiting_validation),
      images_proof: proofs
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((proof) => proof.image_url)
        .filter(Boolean),
      created_at: row.created_at ? Date.parse(row.created_at) : Date.now(),
      published_at: row.published_at ? Date.parse(row.published_at) : null,
      sold_at: row.sold_at ? Date.parse(row.sold_at) : null,
    };
  },

  mergeBackendRow(row) {
    if (!row) return null;
    const mapped = this.fromBackendRow(row);
    const index = this.accounts.findIndex((item) => item.id === mapped.id);
    const existing = index >= 0 ? this.accounts[index] : null;
    const merged = { ...existing, ...mapped };
    if (!mapped.images_proof.length && existing?.images_proof) {
      merged.images_proof = existing.images_proof;
    }
    [
      "login_method",
      "account_email",
      "account_password",
      "recovery_email",
      "backup_email",
    ].forEach((field) => {
      if (existing && existing[field] !== undefined) {
        merged[field] = existing[field];
      }
    });
    if (index >= 0) this.accounts[index] = merged;
    else this.accounts.unshift(merged);
    this.save();
    return merged;
  },

  async hydrateBackendAccounts() {
    if (!this.backendEnabled()) return false;
    const rows = await MickaBackend.query("game_accounts", (query) =>
      query
        .select("*, account_proofs(image_url, sort_order)")
        .order("created_at", { ascending: false }),
    );
    if (!Array.isArray(rows)) return false;
    const cached = new Map(this.accounts.map((account) => [account.id, account]));
    this.accounts = rows.map((row) => {
      const account = this.fromBackendRow(row);
      const previous = cached.get(account.id);
      if (previous) {
        [
          "login_method",
          "account_email",
          "account_password",
          "recovery_email",
          "backup_email",
        ].forEach((field) => {
          if (previous[field] !== undefined) account[field] = previous[field];
        });
      }
      return account;
    });
    this.save();
    return true;
  },

  async hydrateBackendCredentials(accountIds = []) {
    if (!this.backendEnabled()) return 0;
    const ids = [...new Set(accountIds.filter(Boolean))].slice(0, 30);
    let updated = 0;
    for (const id of ids) {
      try {
        const credentials = await MickaBackend.rpc("get_account_credentials", {
          p_account_id: id,
        });
        const account = this.find(id);
        if (!credentials || !account) continue;
        const secrets = {
          login_method: credentials.login_method || "",
          account_email: credentials.account_email || "",
          account_password: credentials.account_password || "",
          recovery_email: credentials.recovery_email || "",
          backup_email: credentials.backup_email || "",
        };
        Object.assign(account, secrets);
        LocalSecrets.remember(id, secrets);
        updated++;
      } catch (error) {
        console.warn("Accès du compte indisponibles", id, error);
      }
    }
    if (updated) this.save();
    return updated;
  },

  async addBackend(data, seller) {
    if (!this.backendEnabled()) return this.add(data, seller);
    if (!seller || !seller.id) {
      throw new Error("Connectez-vous pour publier une annonce.");
    }

    const images = Array.isArray(data.images_proof)
      ? data.images_proof.slice(0, 50)
      : [];

    // Les inserts directs sur game_accounts/account_credentials/account_proofs
    // sont bloqués par RLS (0004) : la publication passe par l'RPC serveur, qui
    // recrée l'annonce, les identifiants et les preuves en une transaction.
    let row;
    try {
      row = await MickaBackend.rpc("create_account_listing", {
        p_game_type: data.game_type,
        p_title: data.title,
        p_description: data.description || "",
        p_price_ar: Number(data.price_ar || 0),
        p_seller_phone: data.seller_phone || "",
        p_login_method: data.login_method || "",
        p_account_email: data.account_email || "",
        p_account_password: data.account_password || "",
        p_recovery_email: data.recovery_email || "",
        p_backup_email: data.backup_email || "",
        p_proof_urls: images,
      });
    } catch (error) {
      throw new Error(
        error?.message || "Publication de l'annonce impossible.",
      );
    }

    if (!row || !row.id) {
      throw new Error("Publication de l'annonce impossible.");
    }

    const account = this.fromBackendRow(row);
    account.images_proof = images;
    LocalSecrets.remember(account.id, data);
    this.accounts.unshift(account);
    this.save();
    return account;
  },

  async reserveBackend(id, userId) {
    if (!this.backendEnabled()) return this.reserve(id, userId);
    const row = await MickaBackend.rpc("reserve_account", {
      p_account_id: id,
    });
    const account = this.mergeBackendRow(row) || this.find(id);
    if (!account) return null;
    account.status = "reserve";
    account.reserved_by = userId || account.reserved_by;
    account.reserved_until = row?.reserved_until
      ? Date.parse(row.reserved_until)
      : Date.now() + RESERVATION_MINUTES * 60 * 1000;
    account.awaiting_validation = false;
    this.save();
    return account;
  },

  async releaseBackend(id) {
    if (!this.backendEnabled()) return null;
    if (
      typeof AuthModel !== "undefined" &&
      AuthModel &&
      !AuthModel.currentUser
    ) {
      return null;
    }
    try {
      const row = await MickaBackend.rpc("release_account", {
        p_account_id: id,
      });
      return this.mergeBackendRow(row);
    } catch (error) {
      console.warn("Libération Supabase impossible", error);
      return null;
    }
  },

  async expireBackendReservations() {
    if (!this.backendEnabled()) return 0;
    if (
      typeof AuthModel !== "undefined" &&
      AuthModel &&
      !AuthModel.currentUser
    ) {
      return 0;
    }
    if (Date.now() - (this._lastBackendExpire || 0) < 30000) return 0;
    this._lastBackendExpire = Date.now();
    try {
      return Number(
        (await MickaBackend.rpc("expire_reservations")) || 0,
      );
    } catch (error) {
      console.warn("Expiration Supabase des réservations impossible", error);
      return 0;
    }
  },
};

export const TransactionStoreModel = {
  KEY: "mickastore_transactions",
  transactions: [],

  load() {
    const data = storeRead(this.KEY, []);
    this.transactions = Array.isArray(data) ? data : [];
  },

  save() {
    return storeWrite(this.KEY, this.transactions);
  },

  all() {
    return [...this.transactions];
  },

  find(id) {
    return this.transactions.find((t) => t.id === id) || null;
  },

  pending() {
    return this.transactions.filter((t) => t.status === "en_attente");
  },

  forBuyer(userId) {
    return this.transactions.filter((t) => t.buyer_id === userId);
  },

  forSeller(userId) {
    return this.transactions.filter((t) => t.seller_id === userId);
  },

  create(data) {
    return this.createMany([data])[0];
  },

  createMany(dataList) {
    const txs = (dataList || []).map((data) => ({
      id: storeUid("TRX"),
      group_id: data.group_id || storeUid("GRP"),
      buyer_id: data.buyer_id,
      buyer_name: data.buyer_name,
      account_id: data.account_id,
      seller_id: data.seller_id || "",
      account_title: data.account_title || "",
      price_ar: Number(data.price_ar || 0),
      payment_operator: data.payment_operator,
      buyer_phone: data.buyer_phone,
      sms_reference: data.sms_reference,
      screenshot_url: data.screenshot_url || "",
      status: "en_attente",
      created_at: Date.now(),
    }));
    this.transactions.unshift(...txs);
    if (!this.save()) {
      const ids = new Set(txs.map((tx) => tx.id));
      this.transactions = this.transactions.filter((tx) => !ids.has(tx.id));
      throw new Error(
        "Stockage local plein — réduisez le nombre ou la taille des images.",
      );
    }
    return txs;
  },

  validate(id) {
    const tx = this.find(id);
    if (!tx || tx.status !== "en_attente") return null;
    tx.status = "valide";
    tx.validated_at = Date.now();
    this.save();
    return tx;
  },

  reject(id, reason = "") {
    const tx = this.find(id);
    if (!tx || tx.status !== "en_attente") return null;
    tx.status = "rejete";
    tx.rejected_at = Date.now();
    tx.rejection_reason = reason;
    this.save();
    return tx;
  },

  backendEnabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

  strictBackend() {
    return Boolean(
      typeof window !== "undefined" &&
        window.MICKASTORE_CONFIG &&
        window.MICKASTORE_CONFIG.requireBackend === true,
    );
  },

  fromBackendRow(row) {
    return {
      ...row,
      _backend: true,
      price_ar: Number(row.price_ar || 0),
      status: row.status || "en_attente",
      created_at: row.created_at ? Date.parse(row.created_at) : Date.now(),
      validated_at: row.validated_at ? Date.parse(row.validated_at) : undefined,
      rejected_at: row.rejected_at ? Date.parse(row.rejected_at) : undefined,
    };
  },

  upsertBackend(rows = []) {
    if (!Array.isArray(rows) || rows.length === 0) return [];
    const mapped = rows.map((row) => this.fromBackendRow(row));
    const byId = new Map(this.transactions.map((tx) => [tx.id, tx]));
    mapped.forEach((tx) => byId.set(tx.id, { ...byId.get(tx.id), ...tx }));
    this.transactions = [...byId.values()].sort(
      (a, b) => b.created_at - a.created_at,
    );
    if (!this.strictBackend()) this.save();
    return mapped;
  },

  async hydrateBackendTransactions() {
    if (!this.backendEnabled()) return false;
    const rows = await MickaBackend.query("transactions", (query) =>
      query.select("*").order("created_at", { ascending: false }),
    );
    if (!Array.isArray(rows)) return false;
    const mapped = rows.map((row) => this.fromBackendRow(row));
    // Les transactions locales non synchronisées (déclaration en cours d'envoi)
    // restent visibles au lieu d'être écrasées par l'état distant.
    const remoteIds = new Set(mapped.map((tx) => tx.id));
    const localOnly = this.strictBackend()
      ? []
      : this.transactions.filter(
          (tx) => !tx._backend && !remoteIds.has(tx.id),
        );
    this.transactions = [...mapped, ...localOnly].sort(
      (a, b) => b.created_at - a.created_at,
    );
    if (!this.strictBackend()) this.save();
    return true;
  },

  async submitBackend(data) {
    if (!this.backendEnabled()) {
      throw new Error("Paiement en ligne indisponible : Supabase non configuré.");
    }
    const row = await MickaBackend.rpc("submit_account_payment", {
      p_account_id: data.account_id,
      p_payment_operator: data.payment_operator,
      p_buyer_phone: data.buyer_phone,
      p_sms_reference: data.sms_reference,
      p_screenshot_url: data.screenshot_url || "",
    });
    if (!row || !row.id) {
      throw new Error("Enregistrement de la transaction impossible.");
    }
    return this.upsertBackend([row])[0];
  },
};

export const NotificationStoreModel = {
  KEY: "mickastore_notifications",
  notifications: [],

  load() {
    const data = storeRead(this.KEY, []);
    this.notifications = Array.isArray(data) ? data : [];
  },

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

  fromBackendRow(row) {
    return {
      ...row,
      _backend: true,
      read: Boolean(row.read_at),
      meta: row.meta || {},
      created_at: row.created_at ? Date.parse(row.created_at) : Date.now(),
    };
  },

  async hydrateBackendNotifications() {
    const user = typeof AuthModel !== "undefined" ? AuthModel.currentUser : null;
    if (!this.backendEnabled() || !user) return false;
    const rows = await MickaBackend.query("notifications", (query) =>
      query
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
    );
    if (!Array.isArray(rows)) return false;
    this.notifications = rows.map((row) => this.fromBackendRow(row));
    return true;
  },

  save() {
    if (this.backendEnabled()) return false;
    return storeWrite(this.KEY, this.notifications);
  },

  add(userId, type, title, message, meta = {}) {
    if (!userId || this.backendEnabled()) return null;
    const notif = {
      id: storeUid("NTF"),
      user_id: userId,
      type,
      title,
      message,
      meta,
      read: false,
      created_at: Date.now(),
    };
    this.notifications.unshift(notif);
    this.save();
    return notif;
  },

  forUser(userId) {
    return this.notifications.filter((n) => n.user_id === userId);
  },

  unreadCount(userId) {
    return this.notifications.filter((n) => n.user_id === userId && !n.read)
      .length;
  },

  async markRead(id) {
    if (this.backendEnabled()) {
      try {
        await MickaBackend.rpc("mark_notification_read", { p_id: id });
      } catch (error) {
        console.warn("Notification Supabase indisponible", error);
      }
    }
    const notif = this.notifications.find((n) => n.id === id);
    if (notif) {
      notif.read = true;
      this.save();
    }
  },

  async markAllRead(userId) {
    if (this.backendEnabled()) {
      try {
        await MickaBackend.rpc("mark_all_notifications_read");
      } catch (error) {
        console.warn("Notifications Supabase indisponibles", error);
      }
    }
    this.notifications.forEach((n) => {
      if (n.user_id === userId) n.read = true;
    });
    this.save();
  },
};

export const SmsStoreModel = {
  KEY: "mickastore_sms_log",
  messages: [],

  load() {
    const data = storeRead(this.KEY, []);
    this.messages = Array.isArray(data) ? data : [];
  },

  save() {
    return storeWrite(this.KEY, this.messages);
  },

  send(to, message, kind = "info", relatedId = "") {
    const sms = {
      id: storeUid("SMS"),
      to,
      message,
      kind,
      related_id: relatedId,
      status: "simule",
      created_at: Date.now(),
    };
    this.messages.unshift(sms);
    this.save();
    console.info("[SMS simulé] " + to + " : " + message);
    return sms;
  },

  all() {
    return [...this.messages];
  },
};

export const AuditStoreModel = {
  KEY: "mickastore_audit_log",
  entries: [],

  load() {
    const data = storeRead(this.KEY, []);
    this.entries = Array.isArray(data) ? data : [];
  },

  save() {
    return storeWrite(this.KEY, this.entries);
  },

  add(action, email, details = {}) {
    const entry = {
      id: storeUid("AUD"),
      action,
      email: email || "inconnu",
      details,
      user_agent:
        typeof navigator !== "undefined" ? navigator.userAgent : "n/a",
      created_at: Date.now(),
    };
    this.entries.unshift(entry);
    if (this.entries.length > 300) this.entries = this.entries.slice(0, 300);
    this.save();
    return entry;
  },

  all() {
    return [...this.entries];
  },
};

export const AdminAuthModel = {
  SESSION_MINUTES: 60,
  session: null,

  isBackendEnabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

  async login(email, password) {
    if (!this.isBackendEnabled()) {
      throw new Error(
        "Administration sécurisée indisponible : configurez Supabase.",
      );
    }

    const data = await MickaBackend.signInWithPassword(
      String(email || "").trim(),
      password,
    );
    const profile = await MickaBackend.getProfile();
    if (!profile || profile.role !== "admin") {
      this.session = null;
      throw new Error("Ce compte ne possède pas le rôle administrateur.");
    }

    this.session = {
      user_id: profile.id || data?.user?.id,
      email: profile.email || data?.user?.email || "",
      login_at: Date.now(),
      expires_at: Date.now() + this.SESSION_MINUTES * 60 * 1000,
    };
    return this.session;
  },

  async hydrate() {
    if (!this.isBackendEnabled()) {
      this.session = null;
      return null;
    }

    try {
      const backendSession = await MickaBackend.getSession();
      if (!backendSession) {
        this.session = null;
        return null;
      }
      const profile = await MickaBackend.getProfile();
      if (!profile || profile.role !== "admin") {
        this.session = null;
        return null;
      }
      this.session = {
        user_id: profile.id || backendSession.user?.id,
        email: profile.email || backendSession.user?.email || "",
        login_at: Date.now(),
        expires_at: Date.now() + this.SESSION_MINUTES * 60 * 1000,
      };
      return this.session;
    } catch (error) {
      console.warn("Session administrateur Supabase indisponible", error);
      this.session = null;
      return null;
    }
  },

  current() {
    if (!this.session) return null;
    if (!this.session.expires_at || Date.now() > this.session.expires_at) {
      this.session = null;
      return null;
    }
    return this.session;
  },

  async logout() {
    this.session = null;
    if (this.isBackendEnabled()) {
      try {
        await MickaBackend.signOut();
      } catch (error) {
        console.warn("Déconnexion administrateur Supabase impossible", error);
      }
    }
  },
};

export const StoreModel = {
  load() {
    AccountStoreModel.load();
    TransactionStoreModel.load();
    NotificationStoreModel.load();
    SmsStoreModel.load();
    AuditStoreModel.load();
  },

  async hydrateBackend() {
    if (
      typeof AccountStoreModel === "undefined" ||
      typeof AccountStoreModel.backendEnabled !== "function" ||
      !AccountStoreModel.backendEnabled()
    ) {
      return false;
    }

    try {
      await AccountStoreModel.hydrateBackendAccounts();
    } catch (error) {
      console.warn("Catalogue Supabase des comptes indisponible", error);
    }

    try {
      await TransactionStoreModel.hydrateBackendTransactions();
    } catch (error) {
      console.warn("Transactions Supabase indisponibles", error);
    }

    try {
      await NotificationStoreModel.hydrateBackendNotifications();
    } catch (error) {
      console.warn("Notifications Supabase indisponibles", error);
    }

    try {
      await OrderStoreModel.hydrateBackendOrders();
    } catch (error) {
      console.warn("Commandes Supabase indisponibles", error);
    }

    if (
      typeof AuthModel !== "undefined" &&
      AuthModel &&
      AuthModel.currentUser
    ) {
      const accountIds = TransactionStoreModel.transactions
        .filter((tx) => tx.status === "valide")
        .map((tx) => tx.account_id)
        .filter(Boolean);
      if (accountIds.length) {
        await AccountStoreModel.hydrateBackendCredentials(accountIds);
      }
    }
    return true;
  },
};

export const MarketNotifications = {
  paymentSubmitted(transaction, account) {
    const gameType = account?.game_type || "Compte";
    const shortId = String(account?.id || transaction.account_id || "").slice(-4);
    const title = account?.title || transaction.account_title || "votre compte";
    NotificationStoreModel.add(
      ADMIN_USER_ID,
      "payment_pending",
      "Nouvelle transaction en attente",
      `Compte ${gameType} #${shortId} — ${formatAr(transaction.price_ar)} — Réf : ${transaction.sms_reference}.`,
      { transaction_id: transaction.id, account_id: transaction.account_id },
    );
    SmsStoreModel.send(
      ADMIN_SMS_PHONE,
      `MickaStore : Nouvelle transaction en attente pour le compte ${gameType} #${shortId}. Réf : ${transaction.sms_reference}.`,
      "admin_transaction",
      transaction.id,
    );
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_pending",
      "Paiement en cours de vérification",
      `Votre déclaration pour « ${title} » a bien été reçue. Référence : ${transaction.sms_reference}.`,
      { transaction_id: transaction.id },
    );
  },

  paymentValidated(transaction, account) {
    const title = account?.title || transaction.account_title || "votre compte";
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_validated",
      "Accès disponibles !",
      `Paiement validé pour « ${title} ». Vos identifiants secrets sont disponibles dans l'historique.`,
      { transaction_id: transaction.id, account_id: transaction.account_id },
    );
    if (!account?.vender_id) return;
    NotificationStoreModel.add(
      account.vender_id,
      "account_sold",
      "Votre compte a été vendu",
      `« ${title} » a été vendu. Votre transfert Mobile Money de ${formatAr(transaction.price_ar)} est en cours d'envoi.`,
      { transaction_id: transaction.id, account_id: account.id },
    );
    if (!account.seller_phone) return;
    SmsStoreModel.send(
      account.seller_phone,
      `MickaStore : Votre compte a été validé et vendu. Votre transfert Mobile Money de ${formatAr(transaction.price_ar)} est en cours d'envoi.`,
      "seller_sale",
      transaction.id,
    );
  },

  paymentRejected(transaction, account, reason) {
    const title = account?.title || transaction.account_title || "votre compte";
    NotificationStoreModel.add(
      transaction.buyer_id,
      "payment_rejected",
      "Paiement rejeté",
      `Votre paiement pour « ${title} » a été rejeté${reason ? " : " + reason : ""}. Contactez le support.`,
      { transaction_id: transaction.id },
    );
    SmsStoreModel.send(
      transaction.buyer_phone || "acheteur",
      "MickaStore : Référence de paiement invalide. Votre commande a été rejetée. Contactez le support.",
      "buyer_rejection",
      transaction.id,
    );
  },

  accountPublished(account) {
    if (!account?.vender_id) return;
    NotificationStoreModel.add(
      account.vender_id,
      "account_published",
      "Annonce en ligne",
      `« ${account.title} » est maintenant visible dans la boutique.`,
      { account_id: account.id },
    );
  },
};

console.log("StoreModel loaded");

globalThis.RESERVATION_MINUTES = RESERVATION_MINUTES;
globalThis.ADMIN_SMS_PHONE = ADMIN_SMS_PHONE;
globalThis.ADMIN_USER_ID = ADMIN_USER_ID;
globalThis.PAYMENT_OPERATORS = PAYMENT_OPERATORS;
globalThis.whatsappLink = whatsappLink;
globalThis.storeRead = storeRead;
globalThis.storeWrite = storeWrite;
globalThis.gameCoverFor = gameCoverFor;
globalThis.storeUid = storeUid;
globalThis.formatAr = formatAr;
globalThis.escapeHtml = escapeHtml;
globalThis.formatDate = formatDate;
globalThis.statusLabelFor = statusLabelFor;
globalThis.ImageUtil = ImageUtil;
globalThis.LocalSecrets = LocalSecrets;
globalThis.AccountStoreModel = AccountStoreModel;
globalThis.TransactionStoreModel = TransactionStoreModel;
globalThis.NotificationStoreModel = NotificationStoreModel;
globalThis.SmsStoreModel = SmsStoreModel;
globalThis.AuditStoreModel = AuditStoreModel;
globalThis.AdminAuthModel = AdminAuthModel;
globalThis.StoreModel = StoreModel;
globalThis.MarketNotifications = MarketNotifications;
