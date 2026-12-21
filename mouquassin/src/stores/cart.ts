import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
  image: string;
}

const MAX_QTY_PER_ITEM = 50;

interface CartState {
  items: CartItem[];
  /** Idempotent add: ensures the variant is in the cart with qty 1, never
   *  increments an existing line (quantity changes happen in the drawer). */
  ensureItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  syncPrices: (updates: Record<string, { price: number; name?: string; image?: string }>) => void;
  clearCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      ensureItem: (item) => {
        set((state) => {
          const exists = state.items.some(
            (i) => i.productId === item.productId && i.size === item.size
          );
          // Same reference = no state change (safe for double-clicks).
          if (exists) return state;
          return { items: [...state.items, { ...item, quantity: 1 }] };
        });
      },

      removeItem: (productId, size) => {
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.productId === productId && i.size === size)
          ),
        }));
      },

      updateQuantity: (productId, size, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId, size);
          return;
        }
        const safeQty = Math.min(MAX_QTY_PER_ITEM, Math.floor(quantity));
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId && i.size === size ? { ...i, quantity: safeQty } : i
          ),
        }));
      },

      syncPrices: (updates) => {
        set((state) => ({
          items: state.items.map((item) => {
            const u = updates[item.productId];
            if (!u) return item;
            if (u.price === item.price && (!u.name || u.name === item.name) && (!u.image || u.image === item.image)) return item;
            return { ...item, price: u.price, name: u.name || item.name, image: u.image || item.image };
          }),
        }));
      },

      clearCart: () => set({ items: [] }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      totalPrice: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    {
      name: "lyzane-cart",
    }
  )
);
