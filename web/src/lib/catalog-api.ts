import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import {
  GAMES,
  GIFTCARDS,
  ALL_GAMES,
  ALL_PRODUCTS,
  findGame,
  productsForGame,
} from "@/data/catalog";
import { firebaseDb } from "@/lib/firebase";
import type { Game, Product } from "@/types/catalog";

/**
 * Couche d'accès au catalogue.
 *
 * - Firebase configuré : lecture de `games` et `products` dans Firestore.
 * - Sinon : catalogue local (mode démo) afin de développer l'UI hors ligne.
 *
 * Les règles de sécurité Firestore doivent autoriser la lecture publique de
 * ces deux collections.
 */

function fromDoc<T extends { id: string }>(id: string, data: unknown): T {
  return { id, ...(data as Omit<T, "id">) } as T;
}

function mergeLocalGame<T extends Game>(game: T): T {
  const local = ALL_GAMES.find((item) => item.id === game.id || item.slug === game.slug);
  if (!local) return game;
  const image =
    game.image && /^https?:\/\//.test(game.image)
      ? game.image
      : local.image || game.image?.replace(/\.png$/i, ".webp");
  return {
    ...local,
    ...game,
    image,
    accent: game.accent || local.accent,
    initials: game.initials || local.initials,
    fields: game.fields?.length ? game.fields : local.fields,
    deliveryMinutes: game.deliveryMinutes || local.deliveryMinutes,
  };
}

/**
 * Une fois Firestore détecté indisponible, on évite de re-payer le timeout
 * à chaque navigation : le catalogue local est servi pendant 60 s.
 */
let firestoreDownUntil = 0;
const FIRESTORE_COOLDOWN_MS = 60_000;

function markFirestoreDown() {
  firestoreDownUntil = Date.now() + FIRESTORE_COOLDOWN_MS;
}

function canUseFirestore(): boolean {
  return Boolean(firebaseDb) && Date.now() > firestoreDownUntil;
}

/**
 * Firestore peut rester « offline » plusieurs secondes (base non provisionnée,
 * réseau instable). On plafonne l'attente pour ne jamais bloquer l'UI : au-delà,
 * le catalogue local prend le relais.
 */
function withTimeout<T>(promise: Promise<T>, ms = 8_000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Firestore timeout")),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function fetchGames(options?: { includeInactive?: boolean }): Promise<Game[]> {
  // Les cartes indisponibles restent affichées sur l'accueil, mais non cliquables.
  const includeInactive = options?.includeInactive ?? true;
  if (!firebaseDb || !canUseFirestore()) {
    const list = GAMES;
    return includeInactive ? list : list.filter((g) => g.active !== false);
  }
  try {
    const snapshot = await withTimeout(
      getDocs(
        query(collection(firebaseDb, "games"), orderBy("order", "asc")),
      ),
    );
    const list = snapshot.empty
      ? GAMES
      : snapshot.docs
          .map((item) => mergeLocalGame(fromDoc<Game>(item.id, item.data())))
          .filter((game) => game.category === "topup");
    return includeInactive ? list : list.filter((game) => game.active !== false);
  } catch (error) {
    markFirestoreDown();
    console.warn("[catalog] Firestore indisponible, catalogue local utilisé", error);
    const list = GAMES;
    return includeInactive ? list : list.filter((g) => g.active !== false);
  }
}

export async function fetchGiftCards(options?: { includeInactive?: boolean }): Promise<Game[]> {
  // Les cartes indisponibles restent affichées sur l'accueil, mais non cliquables.
  const includeInactive = options?.includeInactive ?? true;
  if (!firebaseDb || !canUseFirestore()) {
    return includeInactive ? GIFTCARDS : GIFTCARDS.filter((g) => g.active !== false);
  }
  try {
    const snapshot = await withTimeout(
      getDocs(
        query(
          collection(firebaseDb, "games"),
          where("category", "==", "giftcard"),
          orderBy("order", "asc"),
        ),
      ),
    );
    const list = snapshot.empty
      ? GIFTCARDS
      : snapshot.docs.map((item) => mergeLocalGame(fromDoc<Game>(item.id, item.data())));
    return includeInactive ? list : list.filter((game) => game.active !== false);
  } catch (error) {
    markFirestoreDown();
    console.warn("[catalog] Firestore indisponible, cartes locales utilisées", error);
    return includeInactive ? GIFTCARDS : GIFTCARDS.filter((g) => g.active !== false);
  }
}

export async function fetchProducts(
  gameId?: string,
  options?: { includeInactive?: boolean },
): Promise<Product[]> {
  // Les cartes indisponibles restent affichées sur l'accueil, mais non cliquables.
  const includeInactive = options?.includeInactive ?? true;
  if (!firebaseDb || !canUseFirestore()) {
    const list = gameId ? productsForGame(gameId) : ALL_PRODUCTS;
    return includeInactive ? list : list.filter((p) => p.active !== false && p.inStock !== false);
  }
  try {
    const base = collection(firebaseDb, "products");
    const snapshot = await withTimeout(
      getDocs(gameId ? query(base, where("gameId", "==", gameId)) : base),
    );
    const list = snapshot.empty
      ? (gameId ? productsForGame(gameId) : ALL_PRODUCTS)
      : snapshot.docs.map((item) => fromDoc<Product>(item.id, item.data()));
    return includeInactive ? list : list.filter((p) => p.active !== false && p.inStock !== false);
  } catch (error) {
    markFirestoreDown();
    console.warn("[catalog] Firestore indisponible, produits locaux utilisés", error);
    const list = gameId ? productsForGame(gameId) : ALL_PRODUCTS;
    return includeInactive ? list : list.filter((p) => p.active !== false && p.inStock !== false);
  }
}

export async function fetchGame(slug: string): Promise<Game | undefined> {
  if (!firebaseDb || !canUseFirestore()) return findGame(slug);
  try {
    const snapshot = await withTimeout(
      getDoc(doc(firebaseDb, "games", slug)),
    );
    if (snapshot.exists()) return mergeLocalGame(fromDoc<Game>(snapshot.id, snapshot.data()));
    const local = findGame(slug);
    if (!local) return undefined;
    return local;
  } catch (error) {
    markFirestoreDown();
    console.warn("[catalog] Firestore indisponible, jeu local utilisé", error);
    return findGame(slug);
  }
}

export function findLocalGame(slug: string): Game | undefined {
  return findGame(slug) ?? ALL_GAMES.find((game) => game.id === slug);
}
