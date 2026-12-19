export type OrderStatus =
  | "pending"
  | "processing"
  | "delivered"
  | "rejected"
  | "refunded";

export type OrderType = "order" | "wallet_topup";

export interface OrderItem {
  gameId: string;
  gameName: string;
  productId: string;
  productName: string;
  quantity: number;
  priceAr: number;
  playerFields: Record<string, string>;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  at: number;
  note?: string;
}

export interface Order {
  id: string;
  reference: string;
  userId: string;
  userEmail: string | null;
  userPhone: string | null;
  type: OrderType;
  items: OrderItem[];
  totalAr: number;
  operator: string;
  senderName: string;
  senderPhone: string;
  transactionRef: string;
  proofPath: string | null;
  status: OrderStatus;
  timeline: OrderTimelineEntry[];
  deliveryNote: string | null;
  createdAt: number;
  updatedAt: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "En attente de vérification",
  processing: "En cours de traitement",
  delivered: "Livrée",
  rejected: "Rejetée",
  refunded: "Annulée",
};

export const ORDER_STATUS_TONES: Record<
  OrderStatus,
  "default" | "secondary" | "success" | "warning" | "danger" | "outline"
> = {
  pending: "warning",
  processing: "default",
  delivered: "success",
  rejected: "warning",
  refunded: "danger",
};
