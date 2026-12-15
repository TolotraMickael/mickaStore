import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartLine {
  key: string;
  gameId: string;
  gameName: string;
  productId: string;
  productName: string;
  priceAr: number;
  quantity: number;
  /** Champs joueur saisis sur la fiche jeu (ID, zone, serveur…). */
  fields: Record<string, string>;
}

export type NewCartLine = Omit<CartLine, "key" | "quantity">;

interface CartState {
  lines: CartLine[];
  add: (line: NewCartLine, quantity?: number) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
}

function lineKey(line: NewCartLine): string {
  return `${line.productId}::${JSON.stringify(line.fields)}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (line, quantity = 1) => {
        const key = lineKey(line);
        const existing = get().lines.find((item) => item.key === key);
        if (existing) {
          set({
            lines: get().lines.map((item) =>
              item.key === key
                ? { ...item, quantity: item.quantity + quantity }
                : item,
            ),
          });
          return;
        }
        set({ lines: [...get().lines, { ...line, key, quantity }] });
      },
      remove: (key) =>
        set({ lines: get().lines.filter((item) => item.key !== key) }),
      setQuantity: (key, quantity) =>
        set({
          lines:
            quantity <= 0
              ? get().lines.filter((item) => item.key !== key)
              : get().lines.map((item) =>
                  item.key === key ? { ...item, quantity } : item,
                ),
        }),
      clear: () => set({ lines: [] }),
      total: () =>
        get().lines.reduce(
          (sum, line) => sum + line.priceAr * line.quantity,
          0,
        ),
      count: () => get().lines.reduce((sum, line) => sum + line.quantity, 0),
    }),
    {
      name: "mickastore_cart_mobile",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
