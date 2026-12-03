"use client";

import { useEffect } from "react";
import { CART_STORAGE_KEY, rehydrateCart } from "@/stores/cart-store";
import { CATALOG_STORAGE_KEY, useCatalogStore } from "@/stores/catalog-store";

/**
 * Loads browser-local demo state once after mount (cart and catalogue
 * overlay) and keeps open tabs in sync through the `storage` event.
 */
export function CartHydrator() {
  useEffect(() => {
    useCatalogStore.getState().hydrate();
    void rehydrateCart();
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY || e.key === null) void rehydrateCart();
      if (e.key === CATALOG_STORAGE_KEY || e.key === null) useCatalogStore.getState().hydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}
