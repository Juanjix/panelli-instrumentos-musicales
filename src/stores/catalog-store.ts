"use client";

/**
 * Effective demo catalogue in the browser.
 *
 * - Seed: the same typed mock data the server renders (imported, immutable).
 * - Overlay: products created or changed in the admin, persisted in
 *   localStorage under `panelli:catalog` (versioned, validated on read).
 * - Effective catalogue and SKU index are derived from seed + overlay.
 *
 * Writes are explicit and atomic: the overlay is serialised and written in
 * one `setItem`; if that fails (quota, private mode) state is not changed and
 * the caller gets an error. Before hydration every consumer sees the seed,
 * which is exactly what the server rendered, so there is no hydration
 * mismatch. This module is the browser-only stand-in for a future backend;
 * nothing on the server reads it.
 */
import { create } from "zustand";
import { products as seedProducts } from "@/data/mock/products";
import { brands, categories } from "@/data/mock/taxonomy";
import { buildSkuIndex, type SkuIndex } from "@/domain/cart";
import { isPublished, mergeCatalog, sanitizeOverlay, type Taxonomy } from "@/domain/catalog";
import type { Product } from "@/domain/types";

export const CATALOG_STORAGE_KEY = "panelli:catalog";
const CATALOG_STORAGE_VERSION = 1;

export const seed: readonly Product[] = seedProducts;
export const taxonomy: Taxonomy = { categories, brands };
export const brandName = (slug: string) => brands.find((b) => b.slug === slug)?.name ?? "";

interface Derived {
  /** Every product, any publication state. */
  all: Product[];
  /** Published products only: what the storefront lists and sells. */
  published: Product[];
  /** Sellable SKUs of published products. */
  skuIndex: SkuIndex;
}

function derive(overlay: readonly Product[]): Derived {
  const all = mergeCatalog(seed, overlay);
  const published = all.filter(isPublished);
  return { all, published, skuIndex: buildSkuIndex(published, brandName) };
}

const seedDerived = derive([]);

export type CommitResult = { ok: true } | { ok: false; error: string };

interface CatalogState extends Derived {
  hydrated: boolean;
  overlay: Product[];
  /** Increments on every successful change; lets screens detect stale previews. */
  revision: number;
  /** Stored records discarded as invalid during the last load. */
  dropped: number;
  hydrate(): void;
  commit(nextOverlay: Product[]): CommitResult;
  reset(): CommitResult;
}

function readStored(): { products: Product[]; dropped: number } {
  try {
    const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return { products: [], dropped: 0 };
    const parsed = JSON.parse(raw) as { version?: unknown; products?: unknown };
    if (parsed?.version !== CATALOG_STORAGE_VERSION) return { products: [], dropped: 1 };
    return sanitizeOverlay(parsed.products, seed, taxonomy);
  } catch {
    return { products: [], dropped: 1 };
  }
}

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  ...seedDerived,
  hydrated: false,
  overlay: [],
  revision: 0,
  dropped: 0,
  hydrate() {
    const { products, dropped } = readStored();
    set({ ...derive(products), overlay: products, dropped, hydrated: true, revision: get().revision + 1 });
  },
  commit(nextOverlay) {
    const { products, dropped } = sanitizeOverlay(nextOverlay, seed, taxonomy);
    if (dropped > 0) return { ok: false, error: "Los cambios no pasaron la validación del catálogo." };
    let payload: string;
    try {
      payload = JSON.stringify({ version: CATALOG_STORAGE_VERSION, updatedAt: new Date().toISOString(), products });
      window.localStorage.setItem(CATALOG_STORAGE_KEY, payload);
    } catch {
      return {
        ok: false,
        error: "No se pudo guardar en este navegador (almacenamiento lleno o bloqueado). No se aplicó ningún cambio.",
      };
    }
    set({ ...derive(products), overlay: products, dropped: 0, revision: get().revision + 1 });
    return { ok: true };
  },
  reset() {
    try {
      window.localStorage.removeItem(CATALOG_STORAGE_KEY);
    } catch {
      return { ok: false, error: "No se pudo acceder al almacenamiento del navegador." };
    }
    set({ ...seedDerived, overlay: [], dropped: 0, revision: get().revision + 1 });
    return { ok: true };
  },
}));

/** Size in bytes (UTF-16 code units ≈ characters) of the stored overlay. */
export function storedCatalogSize(): number {
  try {
    return window.localStorage.getItem(CATALOG_STORAGE_KEY)?.length ?? 0;
  } catch {
    return 0;
  }
}
