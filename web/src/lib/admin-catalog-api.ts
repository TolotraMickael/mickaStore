import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { requireDb } from "@/lib/firebase";
import type { Game, Product } from "@/types/catalog";

function toFirestoreData(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  );
}

export async function addGame(game: Omit<Game, "id">): Promise<string> {
  const db = requireDb();
  const created = await addDoc(collection(db, "games"), {
    ...toFirestoreData(game),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return created.id;
}

export async function saveGame(game: Game): Promise<void> {
  const db = requireDb();
  const { id, ...data } = game;
  await setDoc(
    doc(db, "games", id),
    { ...toFirestoreData(data), updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export async function saveProduct(product: Product): Promise<void> {
  const db = requireDb();
  const { id, ...data } = product;
  await setDoc(
    doc(db, "products", id),
    { ...toFirestoreData(data), updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export async function addProduct(
  product: Omit<Product, "id">,
): Promise<string> {
  const db = requireDb();
  const created = await addDoc(collection(db, "products"), {
    ...toFirestoreData(product),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return created.id;
}

export async function deleteProduct(id: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, "products", id));
}
