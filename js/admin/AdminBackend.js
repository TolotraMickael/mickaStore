// @ts-nocheck

const AdminBackend = {
  enabled() {
    return (
      typeof MickaBackend !== "undefined" &&
      typeof MickaBackend.isConfigured === "function" &&
      MickaBackend.isConfigured()
    );
  },

  async pendingAccounts() {
    if (!this.enabled()) return [];
    const rows = await MickaBackend.query("game_accounts", (query) =>
      query
        .select("*, account_proofs(image_url, sort_order)")
        .eq("status", "en_attente")
        .order("created_at", { ascending: false }),
    );
    return (rows || []).map((row) => ({
      _backend: true,
      id: row.id,
      seller_id: row.seller_id,
      vender_id: row.seller_id,
      seller_name: row.seller_name || "",
      seller_phone: row.seller_phone || "",
      game_type: row.game_type || "",
      title: row.title || "",
      description: row.description || "",
      price_ar: row.price_ar,
      status: row.status,
      created_at: row.created_at ? Date.parse(row.created_at) : Date.now(),
      images_proof: (row.account_proofs || [])
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((proof) => proof.image_url)
        .filter(Boolean),
    }));
  },

  async transactions() {
    if (!this.enabled()) return [];
    const rows = await MickaBackend.query("transactions", (query) =>
      query.select("*").order("created_at", { ascending: false }),
    );
    return (rows || []).map((row) => ({
      ...row,
      _backend: true,
      created_at: row.created_at ? Date.parse(row.created_at) : Date.now(),
    }));
  },

  async getCredentials(accountId) {
    return MickaBackend.rpc("get_account_credentials", {
      p_account_id: accountId,
    });
  },

  async publishAccount(accountId) {
    return MickaBackend.rpc("admin_publish_account", {
      p_account_id: accountId,
    });
  },

  async rejectAccount(accountId, reason) {
    return MickaBackend.rpc("admin_reject_account", {
      p_account_id: accountId,
      p_reason: reason || "",
    });
  },

  async validateTransaction(transactionId) {
    return MickaBackend.rpc("admin_validate_transaction", {
      p_transaction_id: transactionId,
    });
  },

  async rejectTransaction(transactionId, reason) {
    return MickaBackend.rpc("admin_reject_transaction", {
      p_transaction_id: transactionId,
      p_reason: reason || "",
    });
  },
};
