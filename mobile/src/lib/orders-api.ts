import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { firebaseDb, requireDb } from "@/lib/firebase";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderTimelineEntry,
} from "@/types/orders";

function toOrder(id: string, data: Record<string, unknown>): Order {
  return {
    id,
    reference: String(data.reference ?? ""),
    userId: String(data.userId ?? ""),
    userEmail: (data.userEmail as string | null) ?? null,
    userPhone: (data.userPhone as string | null) ?? null,
    type: data.type === "wallet_topup" ? "wallet_topup" : "order",
    items: (data.items as OrderItem[]) ?? [],
    totalAr: Number(data.totalAr ?? 0),
    operator: String(data.operator ?? ""),
    senderName: String(data.senderName ?? ""),
    senderPhone: String(data.senderPhone ?? ""),
    transactionRef: String(data.transactionRef ?? ""),
    proofPath: (data.proofPath as string | null) ?? null,
    status: (data.status as OrderStatus) ?? "pending",
    timeline: (data.timeline as OrderTimelineEntry[]) ?? [],
    deliveryNote: (data.deliveryNote as string | null) ?? null,
    createdAt: Number(data.createdAt ?? 0),
    updatedAt: Number(data.updatedAt ?? 0),
  };
}

/** Projection publique anonyme (collection `tracking`). */
function publicOrder(id: string, data: Record<string, unknown>): Order {
  return {
    ...toOrder(id, data),
    userId: "",
    userEmail: null,
    userPhone: null,
    operator: "",
    senderName: "",
    senderPhone: "",
    transactionRef: "",
    proofPath: null,
  };
}

function trackingData(order: Order) {
  return {
    reference: order.reference,
    type: order.type,
    items: order.items.map((item) => ({
      gameId: item.gameId,
      gameName: item.gameName,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      priceAr: item.priceAr,
    })),
    totalAr: order.totalAr,
    status: order.status,
    timeline: order.timeline,
    deliveryNote: order.deliveryNote,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export interface CreateOrderInput {
  userId: string;
  userEmail: string | null;
  userPhone: string | null;
  type: "order" | "wallet_topup";
  items: OrderItem[];
  totalAr: number;
  operator: string;
  senderName: string;
  senderPhone: string;
  transactionRef: string;
  /** Capture déjà compressée (data URL) par `compressProof`. */
  proofDataUrl?: string | null;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const db = requireDb();
  const orderRef = doc(collection(db, "orders"));
  const id = orderRef.id;
  const now = Date.now();
  const reference = `MS-${new Date(now).getFullYear()}-${id
    .slice(0, 6)
    .toUpperCase()}`;
  const proofPath = input.proofDataUrl ? `proofs/${id}` : null;

  if (input.proofDataUrl) {
    await setDoc(doc(db, "proofs", id), {
      userId: input.userId,
      dataUrl: input.proofDataUrl,
      createdAt: now,
    });
  }

  const order: Omit<Order, "id"> = {
    reference,
    userId: input.userId,
    userEmail: input.userEmail,
    userPhone: input.userPhone,
    type: input.type,
    items: input.items,
    totalAr: input.totalAr,
    operator: input.operator,
    senderName: input.senderName,
    senderPhone: input.senderPhone,
    transactionRef: input.transactionRef,
    proofPath,
    status: "pending",
    timeline: [{ status: "pending", at: now }],
    deliveryNote: null,
    createdAt: now,
    updatedAt: now,
  };

  const created: Order = { ...order, id };
  const batch = writeBatch(db);
  batch.set(orderRef, order);
  batch.set(doc(db, "tracking", reference), trackingData(created));
  await batch.commit();
  return created;
}

export async function listMyOrders(userId: string): Promise<Order[]> {
  if (!firebaseDb) return [];
  const snapshot = await getDocs(
    query(collection(firebaseDb, "orders"), where("userId", "==", userId)),
  );
  return snapshot.docs
    .map((item) => toOrder(item.id, item.data()))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getOrder(orderId: string): Promise<Order | null> {
  if (!firebaseDb) return null;
  const snapshot = await getDoc(doc(firebaseDb, "orders", orderId));
  return snapshot.exists() ? toOrder(snapshot.id, snapshot.data()) : null;
}

export async function trackOrder(reference: string): Promise<Order | null> {
  if (!firebaseDb) return null;
  const normalized = reference.trim().toUpperCase();
  const snapshot = await getDoc(doc(firebaseDb, "tracking", normalized));
  return snapshot.exists()
    ? publicOrder(normalized, snapshot.data())
    : null;
}

export async function getProofDataUrl(path: string): Promise<string> {
  if (path.startsWith("data:image/")) return path;
  const db = requireDb();
  const orderId = path.startsWith("proofs/") ? path.slice(7) : path;
  const snapshot = await getDoc(doc(db, "proofs", orderId));
  if (!snapshot.exists()) throw new Error("Preuve introuvable.");
  return String(snapshot.data().dataUrl ?? "");
}

/**
 * Complète le paiement tant que la commande est en attente / en traitement.
 * La preuve est stockée dans `proofs/{orderId}` si une nouvelle capture est
 * fournie.
 */
export async function attachProof(
  order: Order,
  values: {
    operator: string;
    senderName: string;
    senderPhone: string;
    transactionRef: string;
    proofDataUrl?: string | null;
  },
): Promise<void> {
  const db = requireDb();
  let proofPath = order.proofPath;
  if (values.proofDataUrl) {
    await setDoc(doc(db, "proofs", order.id), {
      userId: order.userId,
      dataUrl: values.proofDataUrl,
      createdAt: Date.now(),
    });
    proofPath = `proofs/${order.id}`;
  }
  await updateDoc(doc(db, "orders", order.id), {
    operator: values.operator,
    senderName: values.senderName,
    senderPhone: values.senderPhone,
    transactionRef: values.transactionRef,
    proofPath,
    updatedAt: Date.now(),
  });
}
