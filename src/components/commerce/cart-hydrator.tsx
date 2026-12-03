"use client";

import { useEffect } from "react";
import { CART_STORAGE_KEY, rehydrateCart } from "@/stores/cart-store";

/** Loads the persisted cart once after mount and keeps tabs in sync. */
export function CartHydrator() {
  useEffect(() => {
    void rehydrateCart();
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) void rehydrateCart();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}
