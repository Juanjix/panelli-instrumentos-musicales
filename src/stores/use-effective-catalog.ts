"use client";

import { useCatalogStore } from "./catalog-store";

/**
 * Effective demo catalogue for storefront islands.
 * `active` is true only after hydration when the admin changed something;
 * until then islands keep the server-rendered (seed) markup untouched.
 */
export function useEffectiveCatalog() {
  const hydrated = useCatalogStore((s) => s.hydrated);
  const overlay = useCatalogStore((s) => s.overlay);
  const all = useCatalogStore((s) => s.all);
  const published = useCatalogStore((s) => s.published);
  const skuIndex = useCatalogStore((s) => s.skuIndex);
  return { hydrated, active: hydrated && overlay.length > 0, overlay, all, published, skuIndex };
}
