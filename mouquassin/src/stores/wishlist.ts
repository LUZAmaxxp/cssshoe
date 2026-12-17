import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WishlistState {
  ids: string[];
  /** Flips membership and returns the new liked state. */
  toggle: (id: string) => boolean;
  has: (id: string) => boolean;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],

      toggle: (id) => {
        const liked = get().ids.includes(id);
        set({
          ids: liked ? get().ids.filter((x) => x !== id) : [...get().ids, id],
        });
        return !liked;
      },

      has: (id) => get().ids.includes(id),
    }),
    {
      name: "lyzane-wishlist",
    }
  )
);

/** True once the persisted wishlist has rehydrated (avoids hydration mismatch). */
export function useWishlistHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useWishlistStore.persist.onFinishHydration(() => onChange()),
    () => useWishlistStore.persist.hasHydrated(),
    () => false
  );
}
