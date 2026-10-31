const test = require("node:test");
const assert = require("node:assert/strict");
const { loadModel, memoryStorage } = require("./helpers/model");

function backendStub(overrides = {}) {
  const calls = [];
  const backend = {
    configured: true,
    session: null,
    profile: null,
    settings: { external: { google: false } },
    signInResult: null,
    signUpResult: null,
    signInError: null,
    signUpError: null,
    signOutError: null,
    isConfigured() {
      return this.configured;
    },
    async getSession() {
      calls.push(["getSession"]);
      return this.session;
    },
    async getProfile() {
      calls.push(["getProfile"]);
      return this.profile;
    },
    async signInWithPassword(email, password) {
      calls.push(["signInWithPassword", email, password]);
      if (this.signInError) throw this.signInError;
      return this.signInResult;
    },
    async signUp(email, password, name) {
      calls.push(["signUp", email, password, name]);
      if (this.signUpError) throw this.signUpError;
      return this.signUpResult;
    },
    async signOut() {
      calls.push(["signOut"]);
      if (this.signOutError) throw this.signOutError;
    },
    async getAuthSettings() {
      calls.push(["getAuthSettings"]);
      return this.settings;
    },
    async signInWithGoogle() {
      calls.push(["signInWithGoogle"]);
    },
    ...overrides,
  };
  return { backend, calls };
}

function authUser(overrides = {}) {
  return {
    id: "user-1",
    email: "alice@example.com",
    user_metadata: { name: "Alice" },
    ...overrides,
  };
}

function profile(overrides = {}) {
  return {
    id: "user-1",
    name: "Alice",
    email: "alice@example.com",
    role: "client",
    provider: "local",
    balance_ar: 12500,
    avatar_url: "",
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("le fallback local conserve l'inscription et la connexion sans Supabase", async () => {
  const { backend } = backendStub({ configured: false });
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  const user = await run(
    "AuthModel.register({ name: 'Alice', email: 'ALICE@example.com', password: 'secret123' })",
  );

  assert.equal(user.email, "alice@example.com");
  assert.equal(run("AuthModel.currentUser.email"), "alice@example.com");
  assert.equal(run("UserModel.name"), "Alice");
  assert.equal(run("AuthModel.backendActive"), false);
});

test("hydrateBackendSession charge la session et le profil Supabase", async () => {
  const { backend, calls } = backendStub();
  backend.session = { user: authUser() };
  backend.profile = profile({ role: "seller", balance_ar: 7000 });
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  const user = await run("AuthModel.hydrateBackendSession()");

  assert.deepEqual(calls, [["getSession"], ["getProfile"]]);
  assert.equal(user.id, "user-1");
  assert.equal(user.name, "Alice");
  assert.equal(user.role, "seller");
  assert.equal(user.balance_ar, 7000);
  assert.equal(run("AuthModel.currentUser.email"), "alice@example.com");
  assert.equal(run("UserModel.balanceAr"), 7000);
  assert.equal(run("AuthModel.backendActive"), true);
});

test("une absence de session Supabase efface la session locale périmée", async () => {
  const storage = memoryStorage({
    mickastore_current_user: JSON.stringify({ email: "old@example.com" }),
  });
  const { backend } = backendStub();
  backend.session = null;
  const { run } = loadModel({ backend, storage });

  run("AuthModel.init()");
  assert.equal(run("AuthModel.currentUser.email"), "old@example.com");
  const user = await run("AuthModel.hydrateBackendSession()");

  assert.equal(user, null);
  assert.equal(run("AuthModel.currentUser"), null);
  assert.equal(storage.getItem("mickastore_current_user"), null);
});

test("login utilise Supabase quand la configuration est active", async () => {
  const { backend, calls } = backendStub();
  backend.signInResult = { user: authUser() };
  backend.profile = profile();
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  const user = await run(
    "AuthModel.login({ email: 'alice@example.com', password: 'secret123' })",
  );

  assert.deepEqual(calls, [
    ["signInWithPassword", "alice@example.com", "secret123"],
    ["getProfile"],
  ]);
  assert.equal(user.email, "alice@example.com");
  assert.equal(run("AuthModel.currentUser.balance_ar"), 12500);
  assert.equal(run("UserModel.balanceAr"), 12500);
});

test("les erreurs Supabase sont traduites en français", async () => {
  const { backend } = backendStub();
  backend.signInError = new Error("Invalid login credentials");
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  await assert.rejects(
    run("AuthModel.login({ email: 'alice@example.com', password: 'bad' })"),
    /Email ou mot de passe incorrect/,
  );
});

test("register attend la confirmation email sans simuler une session", async () => {
  const { backend } = backendStub();
  backend.signUpResult = { user: authUser(), session: null };
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  await assert.rejects(
    run(
      "AuthModel.register({ name: 'Alice', email: 'alice@example.com', password: 'secret123' })",
    ),
    /Vérifiez votre email/,
  );
  assert.equal(run("AuthModel.currentUser"), null);
});

test("logout appelle Supabase et efface la session locale", async () => {
  const { backend, calls } = backendStub();
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  run("AuthModel.currentUser = { email: 'alice@example.com' }");
  await run("AuthModel.logout()");

  assert.deepEqual(calls, [["signOut"]]);
  assert.equal(run("AuthModel.currentUser"), null);
});

test("une session publique Supabase reste anonyme et ne charge pas de profil", async () => {
  const { backend, calls } = backendStub();
  backend.session = null;
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  assert.equal(run("AuthModel.currentUser"), null);
  const user = await run("AuthModel.hydrateBackendSession()");

  assert.equal(user, null);
  assert.equal(run("AuthModel.currentUser"), null);
  assert.equal(run("AuthModel.backendActive"), true);
  assert.deepEqual(calls, [["getSession"]]);
});

test("un backend indisponible conserve la session locale pendant l'hydratation", async () => {
  const storage = memoryStorage({
    mickastore_current_user: JSON.stringify({ email: "local@example.com" }),
  });
  const { backend } = backendStub({
    async getSession() {
      throw new Error("network down");
    },
  });
  const { run } = loadModel({ backend, storage });

  run("AuthModel.init()");
  const user = await run("AuthModel.hydrateBackendSession()");

  assert.equal(user.email, "local@example.com");
  assert.equal(run("AuthModel.currentUser.email"), "local@example.com");
  assert.equal(run("AuthModel.backendActive"), false);
});

test("Google désactivé côté Supabase remonte un message explicite", async () => {
  const { backend, calls } = backendStub();
  backend.settings = { external: { google: false } };
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  await assert.rejects(
    run("AuthModel.loginWithGoogle()"),
    /pas encore activée/,
  );
  assert.deepEqual(calls, [["getAuthSettings"]]);
});

test("Google activé côté Supabase délègue au backend OAuth", async () => {
  const { backend, calls } = backendStub();
  backend.settings = { external: { google: true } };
  const { run } = loadModel({ backend });

  run("AuthModel.init()");
  const user = await run("AuthModel.loginWithGoogle()");

  assert.equal(user, null);
  assert.deepEqual(calls, [["getAuthSettings"], ["signInWithGoogle"]]);
});
