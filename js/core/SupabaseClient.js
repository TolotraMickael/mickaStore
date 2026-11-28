// @ts-nocheck

/**
 * Client Supabase optionnel.
 * - Si `js/core/config.js` contient une URL et une clé anon, le SDK est chargé
 *   depuis le CDN et le backend devient disponible.
 * - Sinon, l'application continue de fonctionner avec localStorage.
 */
export const MickaBackend = {
  _client: null,
  _clientPromise: null,
  _loading: null,

  config() {
    return window.MICKASTORE_CONFIG || {};
  },

  isConfigured() {
    const config = this.config();
    return Boolean(
      config.supabaseUrl &&
        config.supabaseAnonKey &&
        /^https?:\/\//.test(config.supabaseUrl),
    );
  },

  async _loadSdk() {
    if (window.supabase?.createClient) return window.supabase;
    if (this._loading) return this._loading;

    this._loading = new Promise((resolve, reject) => {
      const existing = document.querySelector(
        'script[data-micka-supabase-sdk="true"]',
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(window.supabase));
        existing.addEventListener("error", () =>
          reject(new Error("Chargement du SDK Supabase impossible")),
        );
        return;
      }

      const script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";
      script.async = true;
      script.dataset.mickaSupabaseSdk = "true";
      script.onload = () => resolve(window.supabase);
      script.onerror = () =>
        reject(new Error("Chargement du SDK Supabase impossible"));
      document.head.appendChild(script);
    }).finally(() => {
      this._loading = null;
    });

    return this._loading;
  },

  async init() {
    if (!this.isConfigured()) return null;
    if (this._client) return this._client;

    if (!this._clientPromise) {
      this._clientPromise = (async () => {
        const sdk = await this._loadSdk();
        if (!sdk?.createClient) {
          throw new Error("SDK Supabase indisponible");
        }

        const config = this.config();
        this._client = sdk.createClient(
          config.supabaseUrl,
          config.supabaseAnonKey,
          {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
            },
          },
        );
        return this._client;
      })().finally(() => {
        this._clientPromise = null;
      });
    }

    return this._clientPromise;
  },

  async client() {
    return this.init();
  },

  async signInWithGoogle() {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + window.location.pathname,
      },
    });
    if (error) throw error;
    return data;
  },

  async signInWithPassword(email, password) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  },

  async signUp(email, password, name) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const client = await this.init();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    const client = await this.init();
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async getAuthSettings() {
    if (!this.isConfigured()) return null;
    const config = this.config();
    const response = await fetch(
      config.supabaseUrl.replace(/\/$/, "") + "/auth/v1/settings",
      {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: "Bearer " + config.supabaseAnonKey,
        },
      },
    );
    if (!response.ok) {
      throw new Error("Impossible de lire la configuration Supabase Auth");
    }
    return response.json();
  },

  async getUser() {
    const client = await this.init();
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    return data.user;
  },

  async getProfile() {
    const client = await this.init();
    if (!client) return null;
    const user = await this.getUser();
    if (!user) return null;
    const { data, error } = await client
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async rpc(name, params = {}) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await client.rpc(name, params);
    if (error) throw error;
    return data;
  },

  async query(table, build) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await build(client.from(table));
    if (error) throw error;
    return data;
  },

  async uploadFile(bucket, path, file, options = {}) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { error } = await client.storage
      .from(bucket)
      .upload(path, file, { upsert: false, ...options });
    if (error) throw error;
    return path;
  },

  async createSignedUrl(bucket, path, expiresIn = 600) {
    const client = await this.init();
    if (!client) throw new Error("Backend Supabase non configuré");
    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);
    if (error) throw error;
    return data?.signedUrl || "";
  },

  async onAuthStateChange(callback) {
    const client = await this.init();
    if (!client) return { unsubscribe: () => {} };
    const { data } = client.auth.onAuthStateChange(callback);
    return data.subscription;
  },
};

globalThis.MickaBackend = MickaBackend;
