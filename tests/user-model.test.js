const test = require("node:test");
const assert = require("node:assert/strict");
const { loadModel } = require("./helpers/model");

function backendStub({
  rows = [],
  selectError = null,
  upsertError = null,
  configured = true,
  profile = null,
} = {}) {
  const calls = [];
  const backend = {
    isConfigured: () => configured,
    async getProfile() {
      return profile;
    },
    async query(name, build) {
      calls.push(["query", name]);
      const builder = {
        select(columns) {
          calls.push(["select", columns]);
          return builder;
        },
        eq(column, value) {
          calls.push(["eq", column, value]);
          return builder;
        },
        order(column, options) {
          calls.push(["order", column, options]);
          return builder;
        },
        limit(count) {
          calls.push(["limit", count]);
          return builder;
        },
        upsert(payload, options) {
          calls.push(["upsert", payload, options]);
          return Promise.resolve({ error: upsertError });
        },
        then(resolve, reject) {
          return Promise.resolve({
            data: rows,
            error: selectError,
          }).then(resolve, reject);
        },
      };
      const { data, error } = await build(builder);
      if (error) throw error;
      return data;
    },
  };
  return { backend, calls };
}

test("les profils joueur Supabase hydrate les UID et pseudos", async () => {
  const { backend, calls } = backendStub({
    rows: [
      { game_id: "freefire", uid: "12345678", nickname: "MICKA FF" },
      { game_id: "mlbb", uid: "987654321", nickname: "MLBB LEGEND" },
    ],
  });
  const { run, storage } = loadModel({ backend });

  run("UserModel.id = 'user-1'");
  await run("UserModel.hydrateBackendPlayerProfiles()");

  assert.deepEqual(calls, [
    ["query", "player_profiles"],
    ["select", "game_id,uid,nickname"],
    ["eq", "user_id", "user-1"],
  ]);
  assert.equal(run("UserModel.getGameId('freefire')"), "12345678");
  assert.equal(run("UserModel.getGameNickname('mlbb')"), "MLBB LEGEND");
  const saved = JSON.parse(storage.getItem("mickastore_user"));
  assert.equal(saved.uids.freefire, "12345678");
});

test("un profil joueur est enregistré avec upsert", async () => {
  const { backend, calls } = backendStub();
  const { run } = loadModel({ backend });

  run(`
    UserModel.id = 'user-1';
    UserModel.uids.freefire = '12345678';
    UserModel.nicknames.freefire = 'MICKA FF';
  `);
  await run("UserModel.persistBackendPlayerProfile('freefire')");

  const upsert = calls.find((call) => call[0] === "upsert");
  assert.ok(upsert);
  assert.equal(upsert[1].user_id, "user-1");
  assert.equal(upsert[1].game_id, "freefire");
  assert.equal(upsert[1].uid, "12345678");
  assert.equal(upsert[1].nickname, "MICKA FF");
  assert.match(upsert[1].updated_at, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(upsert[2].onConflict, "user_id,game_id");
});

test("sans utilisateur connecté aucun profil joueur n'est lu ou écrit", async () => {
  const { backend, calls } = backendStub();
  const { run } = loadModel({ backend });

  await run("UserModel.hydrateBackendPlayerProfiles()");
  await run("UserModel.persistBackendPlayerProfile('freefire')");

  assert.deepEqual(calls, []);
});

test("une erreur de lecture conserve les UID locaux", async () => {
  const { backend } = backendStub({ selectError: new Error("network") });
  const { run } = loadModel({ backend });

  run(`
    UserModel.id = 'user-1';
    UserModel.uids.freefire = '11111111';
  `);
  await run("UserModel.hydrateBackendPlayerProfiles()");

  assert.equal(run("UserModel.getGameId('freefire')"), "11111111");
});

test("sans Supabase configuré les profils joueur restent locaux", async () => {
  const { backend, calls } = backendStub({ configured: false });
  const { run } = loadModel({ backend });

  run("UserModel.id = 'user-1'");
  await run("UserModel.hydrateBackendPlayerProfiles()");
  await run("UserModel.persistBackendPlayerProfile('freefire')");

  assert.deepEqual(calls, []);
});

test("les UID joueur par défaut sont vides", () => {
  const { run } = loadModel();

  assert.equal(run("UserModel.getGameId('freefire')"), "");
  assert.equal(run("UserModel.getGameId('pubg')"), "");
  assert.equal(run("UserModel.getGameId('mlbb')"), "");
});

test("le solde est relu depuis le profil Supabase après un achat", async () => {
  const { backend, calls } = backendStub({ profile: { balance_ar: 42000 } });
  const { run } = loadModel({ backend });

  run(`
    UserModel.id = 'user-1';
    UserModel.balanceAr = 50000;
  `);
  await run("UserModel.hydrateBackendBalance()");

  assert.equal(run("UserModel.balanceAr"), 42000);
  assert.deepEqual(calls, []);
});

test("en mode backend obligatoire, les commandes viennent de Supabase sans écriture locale", async () => {
  const rows = [
    {
      id: "ORD-ABC123",
      user_id: "user-1",
      game_id: "freefire",
      product_name: "100 Diamonds",
      product_id: "ff-100",
      quantity: 2,
      total_ar: 10000,
      uid: "12345678",
      status: "paye",
      created_at: "2026-11-28T10:00:00Z",
    },
  ];
  const { backend, calls } = backendStub({ rows });
  const { run, storage } = loadModel({ backend });
  run(`
    window.MICKASTORE_CONFIG = { requireBackend: true };
    AuthModel.currentUser = { id: 'user-1' };
  `);

  assert.equal(await run("OrderStoreModel.hydrateBackendOrders()"), true);
  assert.equal(run("OrderStoreModel.orders.length"), 1);
  assert.equal(run("OrderStoreModel.orders[0].status"), "completed");
  assert.equal(run("OrderStoreModel.orders[0].total"), 10000);
  assert.ok(calls.some((call) => call[0] === "query" && call[1] === "orders"));
  run("OrderStoreModel.addOrder({ id: 'ORD-local' }); Storage.save();");
  assert.equal(run("OrderStoreModel.orders.length"), 1);
  assert.equal(storage.getItem("mickastore_orders"), null);
});
