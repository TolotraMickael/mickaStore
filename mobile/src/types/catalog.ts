export interface GameField {
  key: string;
  labelKey: string;
  placeholderKey: string;
  required: boolean;
}

export interface Game {
  id: string;
  slug: string;
  name: string;
  publisher: string;
  category: "topup" | "giftcard";
  image?: string;
  accent: string;
  initials: string;
  popular: boolean;
  order: number;
  /** Champs à demander à l'utilisateur (ID joueur, zone, pseudo…). */
  fields: GameField[];
  /** Délai de livraison affiché, en minutes. */
  deliveryMinutes: number;
}

export interface Product {
  id: string;
  gameId: string;
  name: string;
  amount: number;
  priceAr: number;
  oldPriceAr?: number;
  badge?: string;
  popular?: boolean;
}

export interface WalletTransaction {
  id: string;
  type: "topup" | "order" | "refund" | "transfer_in" | "transfer_out";
  amountAr: number;
  balanceBeforeAr: number;
  balanceAfterAr: number;
  label: string;
  createdAt: number;
}
