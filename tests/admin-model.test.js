const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { loadModel, memoryStorage } = require("./helpers/model");

const STORE_SOURCE = fs.readFileSync(
  path.join(__dirname, "..", "js", "core", "StoreModel.js"),
  "utf8",
);
const ADMIN_BACKEND_SOURCE = fs.readFileSync(
  path.join(__dirname, "..", "js", "admin", "AdminBackend.js"),
  "utf8",
);

function loadStore({ backend, storage, sessionStorage } = {}) {
  const model = loadModel({ backend, storage, sessionStorage });
  vm.runInContext(STORE_SOURCE, model.context, { filename: "StoreModel.js" });
  vm.runInContext(ADMIN_BACKEND_SOURCE, model.context, {
    filename: "AdminBackend.js",
  });
  return model;
}

function backendStub(overrides = {}) {
  const calls = [];
  const backend = {
    session: { user: { id: "admin-1", email: "admin@mickastore.mg" } },
    profile: {
      id: "admin-1",
      email: "admin@mickastore.mg",
      role: "admin",
    },
    configured: true,
    isConfigured() {
      return this.configured;
    },
    async signInWithPassword(email, password) {
      calls.push(["signInWithPassword", email, password]);
      return { user: { id: "admin-1", email } };
    },
    async getSession() {
      calls.push(["getSession"]);
      return this.session;
    },
    async getProfile() {
      calls.push(["getProfile"]);
      return this.profile;
    },
    async signOut() {
      calls.push(["signOut"]);
    },
    async rpc(name, params) {
      calls.push(["rpc", name, params]);
      return { id: params.p_account_id || params.p_transaction_id };
    },
    async query(table, build) {
      calls.push(["query", table]);
      const query = {
        select() {
          return query;
        },
        eq() {
          return query;
        },
        order() {
          return query;
        },
        then(resolve) {
          resolve([]);
        },
      };
      build(query);
      return [];
    },
    ...overrides,
  };
  return { backend, calls };
}

test("l'admin ne peut pas se connecter sans backend Supabase", async () => {
  const { backend } = backendStub({ configured: false });
  const { run } = loadStore({ backend });
  await assert.rejects(
    run('AdminAuthModel.login("admin@mickastore.mg", "admin123")'),
    /Administration sécurisée indisponible/,
  );
});

test("l'admin refuse un utilisateur Supabase sans rôle admin", async () => {
  const { backend } = backendStub({
    profile: { id: "client-1", email: "client@example.com", role: "client" },
  });
  const { run, storage } = loadStore({ backend });
  await assert.rejects(
    run('AdminAuthModel.login("client@example.com", "secret")'),
    /rôle administrateur/,
  );
  assert.equal(storage.getItem("mickastore_admin_session"), null);
  assert.equal(run("AdminAuthModel.current()"), null);
});

test("la session admin reste en mémoire et n'est pas écrite dans localStorage", async () => {
  const { backend } = backendStub();
  const { run, storage } = loadStore({ backend });
  const session = await run(
    'AdminAuthModel.login("admin@mickastore.mg", "mot-de-passe")',
  );
  assert.equal(session.email, "admin@mickastore.mg");
  assert.equal(storage.getItem("mickastore_admin_session"), null);
  assert.equal(run("AdminAuthModel.current().email"), "admin@mickastore.mg");
});

test("hydrate restaure uniquement une session Supabase avec rôle admin", async () => {
  const { backend } = backendStub();
  const { run } = loadStore({ backend });
  const session = await run("AdminAuthModel.hydrate()");
  assert.equal(session.email, "admin@mickastore.mg");
  assert.equal(run("AdminAuthModel.current().email"), "admin@mickastore.mg");
});

test("hydrate ignore une session Supabase non admin", async () => {
  const { backend } = backendStub({
    profile: { id: "client-1", email: "client@example.com", role: "client" },
  });
  const { run } = loadStore({ backend });
  const session = await run("AdminAuthModel.hydrate()");
  assert.equal(session, null);
  assert.equal(run("AdminAuthModel.current()"), null);
});

test("l'ancien admin local est purgé au démarrage", () => {
  const storage = memoryStorage({
    mickastore_users: JSON.stringify([
      {
        id: "U-ADMIN",
        email: "admin@mickastore.mg",
        password: "admin123",
        role: "admin",
        provider: "local",
      },
      {
        id: "U-CLIENT",
        email: "client@example.com",
        password: "client123",
        role: "client",
        provider: "local",
      },
    ]),
    mickastore_admin_session: JSON.stringify({ email: "admin@mickastore.mg" }),
  });
  const { run, storage: current } = loadModel({ storage });
  run("AuthModel.init()");
  const users = JSON.parse(current.getItem("mickastore_users"));
  assert.deepEqual(
    users.map((user) => user.email),
    ["client@example.com"],
  );
  assert.equal(current.getItem("mickastore_admin_session"), null);
});

test("les identifiants de démonstration ne sont jamais écrits dans localStorage", () => {
  const storage = memoryStorage();
  const sessionStorage = memoryStorage();
  const { run } = loadStore({ storage, sessionStorage });
  const account = run(`(() => {
    AccountStoreModel.accounts = [];
    return AccountStoreModel.add({
      game_type: "Free Fire",
      title: "Compte test",
      description: "Description de test suffisamment longue.",
      price_ar: 25000,
      seller_phone: "034 12 345 67",
      login_method: "Facebook",
      account_email: "secret@example.com",
      account_password: "MotDePasseSecret",
      recovery_email: "recup@example.com",
      backup_email: "",
      images_proof: ["./images/games/freefire.png"]
    }, { id: "U-SELLER", name: "Vendeur" });
  })()`);

  const persisted = storage.getItem("mickastore_game_accounts");
  assert.ok(persisted.includes(account.id));
  assert.equal(persisted.includes("MotDePasseSecret"), false);
  assert.equal(persisted.includes("secret@example.com"), false);

  const secrets = JSON.parse(sessionStorage.getItem("mickastore_demo_secrets"));
  assert.equal(secrets[account.id].account_password, "MotDePasseSecret");
});

test("les identifiants de session sont réattachés en mémoire après rechargement", () => {
  const storage = memoryStorage();
  const sessionStorage = memoryStorage();
  const first = loadStore({ storage, sessionStorage });
  const account = first.run(`(() => {
    AccountStoreModel.accounts = [];
    return AccountStoreModel.add({
      game_type: "Free Fire",
      title: "Compte test",
      description: "Description de test suffisamment longue.",
      price_ar: 25000,
      seller_phone: "034 12 345 67",
      login_method: "Facebook",
      account_email: "secret@example.com",
      account_password: "MotDePasseSecret",
      images_proof: ["./images/games/freefire.png"]
    }, { id: "U-SELLER", name: "Vendeur" });
  })()`);

  const second = loadStore({ storage, sessionStorage });
  second.run("AccountStoreModel.load()");
  const restored = second.run(
    `AccountStoreModel.find("${account.id}").account_password`,
  );
  assert.equal(restored, "MotDePasseSecret");
  assert.equal(
    second.storage.getItem("mickastore_game_accounts").includes("MotDePasseSecret"),
    false,
  );
});

test("les actions admin passent par les RPC Supabase", async () => {
  const { backend, calls } = backendStub();
  const { run } = loadStore({ backend });
  await run("AdminBackend.publishAccount('ACC-1')");
  await run("AdminBackend.rejectAccount('ACC-1', 'Motif')");
  await run("AdminBackend.validateTransaction('TRX-1')");
  await run("AdminBackend.rejectTransaction('TRX-1', 'Motif')");

  assert.deepEqual(
    calls.filter((call) => call[0] === "rpc").map((call) => call[1]),
    [
      "admin_publish_account",
      "admin_reject_account",
      "admin_validate_transaction",
      "admin_reject_transaction",
    ],
  );
});
