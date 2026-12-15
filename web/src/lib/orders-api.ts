import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref as storageRef } from "firebase/storage";
import { firebaseDb, firebaseStorage, requireDb } from "@/lib/firebase";
import { compressProof, isInlineProof } from "@/lib/proof";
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

/**
 * Projection publique d'une commande (collection `tracking`) : aucune donnée
 * personnelle, aucun moyen de paiement. C'est le seul document lisible par
 * toute personne connaissant la référence.
 */
function publicOrder(id: string, data: Record<string, unknown>): Order {
  return {
    id,
    reference: String(data.reference ?? ""),
    userId: "",
    userEmail: null,
    userPhone: null,
    type: data.type === "wallet_topup" ? "wallet_topup" : "order",
    items: (data.items as OrderItem[]) ?? [],
    totalAr: Number(data.totalAr ?? 0),
    operator: "",
    senderName: "",
    senderPhone: "",
    transactionRef: "",
    proofPath: null,
    status: (data.status as OrderStatus) ?? "pending",
    timeline: (data.timeline as OrderTimelineEntry[]) ?? [],
    deliveryNote: (data.deliveryNote as string | null) ?? null,
    createdAt: Number(data.createdAt ?? 0),
    updatedAt: Number(data.updatedAt ?? 0),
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
  proofFile?: File | null;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const db = requireDb();
  const orderRef = doc(collection(db, "orders"));
  const id = orderRef.id;
  const now = Date.now();
  const reference = `MS-${new Date(now).getFullYear()}-${id
    .slice(0, 6)
    .toUpperCase()}`;

  let proofPath: string | null = null;
  if (input.proofFile) {
    try {
      proofPath = await storeProof(id, input.userId, input.proofFile);
    } catch (caught) {
      // La commande doit être créée même si la capture ne peut pas être
      // enregistrée : le client pourra la rajouter depuis le détail.
      console.warn("[orders] preuve non enregistrée", caught);
    }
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

/**
 * Enregistre la preuve de paiement dans `proofs/{orderId}` : capture compressée
 * en data URL (sans Cloud Storage, qui exige le forfait Blaze). Le document de
 * commande ne contient que la référence `proofs/{orderId}`, ce qui garde les
 * listes de commandes légères.
 */
export async function storeProof(
  orderId: string,
  userId: string,
  file: File,
): Promise<string> {
  const db = requireDb();
  const { dataUrl } = await compressProof(file);
  await setDoc(doc(db, "proofs", orderId), {
    userId,
    dataUrl,
    createdAt: Date.now(),
  });
  return `proofs/${orderId}`;
}

export async function getProofUrl(path: string): Promise<string> {
  if (isInlineProof(path)) return path;
  if (path.startsWith("proofs/") && firebaseDb) {
    const snapshot = await getDoc(doc(firebaseDb, "proofs", path.slice(7)));
    if (!snapshot.exists()) throw new Error("Preuve introuvable.");
    return String(snapshot.data().dataUrl ?? "");
  }
  if (!firebaseStorage) throw new Error("Firebase Storage non configuré.");
  return getDownloadURL(storageRef(firebaseStorage, path));
}

export async function getOrder(orderId: string): Promise<Order | null> {
  if (!firebaseDb) return null;
  const snapshot = await getDoc(doc(firebaseDb, "orders", orderId));
  return snapshot.exists()
    ? toOrder(snapshot.id, snapshot.data())
    : null;
}

export async function listMyOrders(userId: string): Promise<Order[]> {
  if (!firebaseDb) return [];
  const snapshot = await getDocs(
    query(collection(firebaseDb, "orders"), where("userId", "==", userId)),
  );
  return snapshot.docs
    .map((item) => toOrder(item.id, item.data()))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 50);
}

export async function listAdminOrders(): Promise<Order[]> {
  if (!firebaseDb) return [];
  const snapshot = await getDocs(
    query(
      collection(firebaseDb, "orders"),
      orderBy("createdAt", "desc"),
      limit(100),
    ),
  );
  return snapshot.docs.map((item) => toOrder(item.id, item.data()));
}

export async function trackOrder(reference: string): Promise<Order | null> {
  if (!firebaseDb) return null;
  const normalized = reference.trim().toUpperCase();
  const snapshot = await getDoc(doc(firebaseDb, "tracking", normalized));
  return snapshot.exists()
    ? publicOrder(normalized, snapshot.data())
    : null;
}

function nextTimeline(
  order: Order,
  status: OrderStatus,
  note?: string,
): OrderTimelineEntry[] {
  return [
    ...order.timeline,
    {
      status,
      at: Date.now(),
      ...(note ? { note } : {}),
    },
  ];
}

export async function updateOrderStatus(
  order: Order,
  status: OrderStatus,
  note?: string,
): Promise<void> {
  const db = requireDb();
  const now = Date.now();
  const timeline = nextTimeline(order, status, note);
  const batch = writeBatch(db);
  batch.update(doc(db, "orders", order.id), {
    status,
    updatedAt: now,
    timeline,
    ...(note ? { deliveryNote: note } : {}),
  });
  batch.set(
    doc(db, "tracking", order.reference),
    {
      status,
      timeline,
      updatedAt: now,
      ...(note ? { deliveryNote: note } : {}),
    },
    { merge: true },
  );
  await batch.commit();
}

export async function setOrderProcessing(order: Order): Promise<void> {
  await updateOrderStatus(order, "processing");
}

/**
 * Complète le paiement d'une commande en attente : la preuve et la référence
 * peuvent être ajoutées ou corrigées par le client tant que l'admin n'a pas
 * encore validé (règle Firestore : statut `pending` uniquement).
 */
export async function attachProof(
  order: Order,
  values: {
    operator: string;
    senderName: string;
    senderPhone: string;
    transactionRef: string;
    proofFile?: File | null;
  },
): Promise<void> {
  const db = requireDb();
  let proofPath = order.proofPath;
  let proofError: string | null = null;
  if (values.proofFile) {
    try {
      proofPath = await storeProof(order.id, order.userId, values.proofFile);
    } catch (caught) {
      proofError =
        caught instanceof Error ? caught.message : "envoi impossible";
    }
  }
  await updateDoc(doc(db, "orders", order.id), {
    operator: values.operator,
    senderName: values.senderName,
    senderPhone: values.senderPhone,
    transactionRef: values.transactionRef,
    proofPath,
    updatedAt: Date.now(),
  });
  if (proofError) {
    throw new Error(
      `Coordonnées enregistrées, mais la preuve n'a pas pu être enregistrée (${proofError}). Réessayez depuis cette page.`,
    );
  }
}

/**
 * Valide une commande : crédite le portefeuille pour une recharge,
 * puis marque la commande comme livrée.
 *
 * L'opération est atomique et **idempotente** : une commande déjà livrée
 * (double-clic admin, deux onglets) n'est jamais créditée deux fois.
 *
 * ⚠️ Réservé aux admins par les règles Firestore. À déplacer dans une
 * Cloud Function lorsque le plan Blaze sera activé (atomicité + audit).
 */
export async function validateOrder(
  order: Order,
  deliveryNote?: string,
): Promise<void> {
  const db = requireDb();
  const orderRef = doc(db, "orders", order.id);
  const userRef = doc(db, "users", order.userId);
  const note = deliveryNote || "Commande validée par l'admin.";

  await runTransaction(db, async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef);
    if (!orderSnapshot.exists()) {
      throw new Error("Commande introuvable.");
    }
    const current = toOrder(orderSnapshot.id, orderSnapshot.data());
    if (current.status === "delivered") return;
    if (current.status === "rejected" || current.status === "refunded") {
      throw new Error("Cette commande est déjà clôturée.");
    }

    const now = Date.now();
    const timeline: OrderTimelineEntry[] = [
      ...current.timeline,
      { status: "delivered", at: now, note },
    ];

    if (current.type === "wallet_topup") {
      const userSnapshot = await transaction.get(userRef);
      const before = Number(userSnapshot.data()?.balanceAr ?? 0);
      const after = before + current.totalAr;
      const transactionRef = doc(collection(db, "walletTransactions"));
      transaction.update(userRef, { balanceAr: after });
      transaction.set(transactionRef, {
        userId: current.userId,
        type: "topup",
        amountAr: current.totalAr,
        balanceBeforeAr: before,
        balanceAfterAr: after,
        label: `Recharge portefeuille ${current.reference}`,
        orderId: current.id,
        createdAt: now,
      });
    }

    transaction.update(orderRef, {
      status: "delivered",
      updatedAt: now,
      timeline,
      deliveryNote: note,
    });
    transaction.set(
      doc(db, "tracking", current.reference),
      {
        status: "delivered",
        timeline,
        deliveryNote: note,
        updatedAt: now,
      },
      { merge: true },
    );
  });
}

/**
 * Rembourse une commande livrée sur le portefeuille du client.
 * Idempotent : un remboursement déjà effectué est ignoré.
 */
export async function refundOrder(
  order: Order,
  note?: string,
): Promise<void> {
  const db = requireDb();
  const orderRef = doc(db, "orders", order.id);
  const userRef = doc(db, "users", order.userId);
  const reason = note || "Remboursé sur le portefeuille.";

  await runTransaction(db, async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef);
    if (!orderSnapshot.exists()) {
      throw new Error("Commande introuvable.");
    }
    const current = toOrder(orderSnapshot.id, orderSnapshot.data());
    if (current.status === "refunded") return;
    if (current.status !== "delivered") {
      throw new Error("Seule une commande livrée peut être remboursée.");
    }

    const now = Date.now();
    const userSnapshot = await transaction.get(userRef);
    const before = Number(userSnapshot.data()?.balanceAr ?? 0);
    const after = before + current.totalAr;
    const transactionRef = doc(collection(db, "walletTransactions"));
    transaction.update(userRef, { balanceAr: after });
    transaction.set(transactionRef, {
      userId: current.userId,
      type: "refund",
      amountAr: current.totalAr,
      balanceBeforeAr: before,
      balanceAfterAr: after,
      label: `Remboursement ${current.reference}`,
      orderId: current.id,
      createdAt: now,
    });
    const timeline: OrderTimelineEntry[] = [
      ...current.timeline,
      { status: "refunded", at: now, note: reason },
    ];
    transaction.update(orderRef, {
      status: "refunded",
      updatedAt: now,
      timeline,
      deliveryNote: reason,
    });
    transaction.set(
      doc(db, "tracking", current.reference),
      {
        status: "refunded",
        timeline,
        deliveryNote: reason,
        updatedAt: now,
      },
      { merge: true },
    );
  });
}
