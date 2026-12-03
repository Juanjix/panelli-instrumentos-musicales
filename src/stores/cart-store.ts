"use client";

/**
 * Client cart state. Thin wrapper around the pure functions in
 * `domain/cart`: the store only keeps `CartLine[]` and persists them.
 *
 * Persistence: localStorage key `panelli:cart`, versioned. Hydration is
 * manual (`skipHydration`) and triggered once by <CartHydrator/>, so
 * server HTML and the first client render always match.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  addLine,
  decrementLine,
  incrementLine,
  removeLine,
  sanitizeLines,
  setLineQuantity,
  type CartLine,
  type CartResult,
  type SkuIndex,
} from "@/domain/cart";

export const CART_STORAGE_KEY = "panelli:cart";
const CART_STORAGE_VERSION = 1;

interface CartState {
  lines: CartLine[];
  hydrated: boolean;
  add(sku: string, quantity: number, index: SkuIndex): CartResult;
  setQuantity(sku: string, quantity: number, index: SkuIndex): CartResult;
  increment(sku: string, index: SkuIndex): CartResult;
  decrement(sku: string, index: SkuIndex): CartResult;
  remove(sku: string): void;
  clear(): void;
}

/** Never throws: private mode or a full quota just disables persistence. */
const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
  removeItem: (k: string) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
}));

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => {
      const apply = (result: CartResult) => {
        if (result.ok) set({ lines: result.lines });
        return result;
      };
      return {
        lines: [],
        hydrated: false,
        add: (sku, quantity, index) => apply(addLine(get().lines, sku, quantity, index)),
        setQuantity: (sku, quantity, index) => apply(setLineQuantity(get().lines, sku, quantity, index)),
        increment: (sku, index) => apply(incrementLine(get().lines, sku, index)),
        decrement: (sku, index) => apply(decrementLine(get().lines, sku, index)),
        remove: (sku) => set({ lines: removeLine(get().lines, sku) }),
        clear: () => set({ lines: [] }),
      };
    },
    {
      name: CART_STORAGE_KEY,
      version: CART_STORAGE_VERSION,
      storage: safeStorage,
      skipHydration: true,
      partialize: (s) => ({ lines: s.lines }),
      // Unknown older versions are discarded rather than guessed at.
      migrate: () => ({ lines: [] }),
      // Whatever is stored is re-validated; malformed data never reaches state.
      merge: (persisted, current) => ({
        ...current,
        lines: sanitizeLines((persisted as { lines?: unknown } | undefined)?.lines),
      }),
      onRehydrateStorage: () => () => {
        useCartStore.setState({ hydrated: true });
      },
    },
  ),
);

export function rehydrateCart() {
  return useCartStore.persist.rehydrate();
}
