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
  ALL_GAMES,
  ALL_PRODUCTS,
  GAMES,
  GIFTCARDS,
  findGame,
  productsForGame,
} from "@/data/catalog";
import { firebaseDb } from "@/lib/firebase";
import type { Game, Product } from "@/types/catalog";

/**
 * Catalogue : Firestore quand il est configuré et joignable, sinon le
 * catalogue local embarqué (mode démo / réseau instable).
 */

let firestoreDownUntil = 0;
const COOLDOWN_MS = 60_000;
const TIMEOUT_MS = 8_000;

function markDown() {
  firestoreDownUntil = Date.now() + COOLDOWN_MS;
}

function canUseFirestore(): boolean {
  return Boolean(firebaseDb) && Date.now() > firestoreDownUntil;
}

function withTimeout<T>(promise: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Firestore timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

function toGame(id: string, data: Record<string, unknown>): Game {
  return { id, ...(data as Omit<Game, "id">) };
}

function mergeLocalGame(game: Game): Game {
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

function toProduct(id: string, data: Record<string, unknown>): Product {
  return { id, ...(data as Omit<Product, "id">) };
}

export async function fetchGames(): Promise<Game[]> {
  // Les cartes indisponibles restent visibles ; elles sont désactivées dans l'UI.
  const local = GAMES;
  if (!canUseFirestore() || !firebaseDb) return local;
  try {
    const snapshot = await withTimeout(
      getDocs(query(collection(firebaseDb, "games"), orderBy("order", "asc"))),
    );
    if (snapshot.empty) return local;
    const mapped = snapshot.docs
      .map((item) => mergeLocalGame(toGame(item.id, item.data())));
    const topups = mapped.filter(
      (game) => !game.category || game.category === "topup",
    );
    return topups.length ? topups : local;
  } catch (error) {
    markDown();
    console.warn("[catalog] Firestore indisponible, catalogue local", error);
    return local;
  }
}

export async function fetchGiftCards(): Promise<Game[]> {
  const local = GIFTCARDS;
  if (!canUseFirestore() || !firebaseDb) return local;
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
    if (!snapshot.empty) {
      return snapshot.docs.map((item) => mergeLocalGame(toGame(item.id, item.data())));
    }
    // Fallback si aucun doc giftcard taggé (ou index/format différent)
    const all = await withTimeout(
      getDocs(query(collection(firebaseDb, "games"), orderBy("order", "asc"))),
    );
    const cards = all.docs
      .map((item) => mergeLocalGame(toGame(item.id, item.data())))
      .filter((game) => game.category === "giftcard");
    return cards.length ? cards : local;
  } catch (error) {
    markDown();
    console.warn("[catalog] Firestore indisponible, cartes locales", error);
    return local;
  }
}

export async function fetchProducts(gameId?: string): Promise<Product[]> {
  if (!canUseFirestore() || !firebaseDb) {
    const list = gameId ? productsForGame(gameId) : ALL_PRODUCTS;
    return list.filter((p) => p.active !== false && p.inStock !== false);
  }
  try {
    const base = collection(firebaseDb, "products");
    const snapshot = await withTimeout(
      getDocs(gameId ? query(base, where("gameId", "==", gameId)) : base),
    );
    if (snapshot.empty) {
      const list = gameId ? productsForGame(gameId) : ALL_PRODUCTS;
      return list.filter((p) => p.active !== false && p.inStock !== false);
    }
    return snapshot.docs
      .map((item) => toProduct(item.id, item.data()))
      .filter((p) => p.active !== false && p.inStock !== false);
  } catch (error) {
    markDown();
    console.warn("[catalog] Firestore indisponible, produits locaux", error);
    const list = gameId ? productsForGame(gameId) : ALL_PRODUCTS;
    return list.filter((p) => p.active !== false && p.inStock !== false);
  }
}

export async function fetchGame(slugOrId: string): Promise<Game | undefined> {
  const local = findGame(slugOrId);
  if (!canUseFirestore() || !firebaseDb) return local;
  try {
    const direct = await withTimeout(getDoc(doc(firebaseDb, "games", slugOrId)));
    if (direct.exists()) return mergeLocalGame(toGame(direct.id, direct.data()));
    const snapshot = await withTimeout(
      getDocs(
        query(
          collection(firebaseDb, "games"),
          where("slug", "==", slugOrId),
        ),
      ),
    );
    const found = snapshot.docs[0];
    if (found) return mergeLocalGame(toGame(found.id, found.data()));
    return local;
  } catch (error) {
    markDown();
    console.warn("[catalog] Firestore indisponible, jeu local", error);
    return local;
  }
}

export function resolveGameImage(game: Game): string | null {
  if (game.image && /^https?:\/\//.test(game.image)) return game.image;
  return null;
}
