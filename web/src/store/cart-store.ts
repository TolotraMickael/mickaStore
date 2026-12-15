import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  gameId: string;
  productId: string;
  quantity: number;
  /** Champs joueur saisis sur la fiche jeu (ID, zone, serveur…). */
  fields: Record<string, string>;
}

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, "quantity" | "fields"> & { fields?: Record<string, string> }, quantity?: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  count: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (line, quantity = 1) => {
        const fields = line.fields ?? {};
        const existing = get().lines.find(
          (item) => item.productId === line.productId,
        );
        if (existing) {
          set({
            lines: get().lines.map((item) =>
              item.productId === line.productId
                ? {
                    ...item,
                    quantity: item.quantity + quantity,
                    fields: { ...item.fields, ...fields },
                  }
                : item,
            ),
          });
          return;
        }
        set({
          lines: [...get().lines, { ...line, fields, quantity }],
        });
      },
      remove: (productId) =>
        set({
          lines: get().lines.filter((item) => item.productId !== productId),
        }),
      setQuantity: (productId, quantity) =>
        set({
          lines:
            quantity <= 0
              ? get().lines.filter((item) => item.productId !== productId)
              : get().lines.map((item) =>
                  item.productId === productId ? { ...item, quantity } : item,
                ),
        }),
      clear: () => set({ lines: [] }),
      count: () =>
        get().lines.reduce((total, line) => total + line.quantity, 0),
    }),
    {
      name: "mickastore_cart_v2",
      version: 2,
      migrate: (persisted) => {
        const state = persisted as Partial<CartState> | undefined;
        return {
          ...state,
          lines: (state?.lines ?? []).map((line) => ({
            ...line,
            fields: line.fields ?? {},
          })),
        } as CartState;
      },
    },
  ),
);
