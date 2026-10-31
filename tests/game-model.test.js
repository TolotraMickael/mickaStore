const test = require("node:test");
const assert = require("node:assert/strict");
const { loadModel } = require("./helpers/model");

function catalogBackend(results) {
  return {
    isConfigured: () => true,
    async query(name, build) {
      const result = results[name];
      const builder = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        order() {
          return this;
        },
        then(resolve, reject) {
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      const { data, error } = await build(builder);
      if (error) throw error;
      return data;
    },
  };
}

const GAMES = {
  data: [
    {
      id: "freefire",
      name: "Free Fire",
      image: "./images/games/freefire.png",
      cover_image: null,
      currency: "Diamonds",
      type: "mobile",
      description: "Recharge Free Fire",
      sort_order: 1,
    },
    {
      id: "mlbb",
      name: "Mobile Legends",
      image: null,
      cover_image: "./images/games/mlbb-bg.png",
      currency: "Diamonds",
      type: "mobile",
      description: "Recharge MLBB",
      sort_order: 2,
    },
  ],
  error: null,
};

const PRODUCTS = {
  data: [
    {
      id: "ff-100",
      game_id: "freefire",
      amount: "100 Diamonds",
      price_ar: 5000,
      badge: "CHEAPEST",
      sort_order: 1,
    },
    {
      id: "mlbb-86",
      game_id: "mlbb",
      amount: "86 Diamonds",
      price_ar: 9000,
      badge: null,
      sort_order: 1,
    },
    {
      id: "missing-game",
      game_id: "unknown",
      amount: "1 Diamond",
      price_ar: 100,
      badge: null,
      sort_order: 1,
    },
  ],
  error: null,
};

test("le catalogue Supabase est mappé et remplace les données statiques", async () => {
  const backend = catalogBackend({ games: GAMES, products: PRODUCTS });
  const { run } = loadModel({ backend });

  run("GameModel.init()");
  const games = await run("GameModel.hydrateBackendCatalog()");

  assert.equal(games.length, 2);
  assert.equal(run("GameModel.backendActive"), true);
  assert.equal(games[0].id, "freefire");
  assert.equal(games[0].coverImage, "./images/games/freefire.png");
  assert.equal(games[0].products[0].price, 5000);
  assert.equal(games[0].products[0].badge, "CHEAPEST");
  assert.equal(games[1].coverImage, "./images/games/mlbb-bg.png");
});

test("le catalogue conserve le jeu courant après hydratation", async () => {
  const backend = catalogBackend({ games: GAMES, products: PRODUCTS });
  const { run } = loadModel({ backend });

  run("GameModel.init(); GameModel.setGame('mlbb')");
  await run("GameModel.hydrateBackendCatalog()");

  assert.equal(run("GameModel.currentGame.id"), "mlbb");
  assert.equal(run("GameModel.currentGame.products[0].id"), "mlbb-86");
});

test("un catalogue vide ou en erreur conserve les données statiques", async () => {
  const backend = catalogBackend({
    games: { data: [], error: null },
    products: PRODUCTS,
  });
  const { run } = loadModel({ backend });

  run("GameModel.init()");
  await run("GameModel.hydrateBackendCatalog()");

  assert.equal(run("GameModel.games.length"), 3);
  assert.equal(run("GameModel.backendActive"), false);
});

test("une erreur Supabase conserve le catalogue local", async () => {
  const backend = catalogBackend({
    games: { data: null, error: new Error("network") },
    products: PRODUCTS,
  });
  const { run } = loadModel({ backend });

  run("GameModel.init()");
  await run("GameModel.hydrateBackendCatalog()");

  assert.equal(run("GameModel.games.length"), 3);
  assert.equal(run("GameModel.games[0].id"), "freefire");
  assert.equal(run("GameModel.backendActive"), false);
});

test("sans Supabase configuré le catalogue statique reste utilisé", async () => {
  const backend = { isConfigured: () => false };
  const { run } = loadModel({ backend });

  run("GameModel.init()");
  await run("GameModel.hydrateBackendCatalog()");

  assert.equal(run("GameModel.games.length"), 3);
  assert.equal(run("GameModel.backendActive"), false);
});
