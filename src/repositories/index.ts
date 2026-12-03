import type { CatalogRepository } from "./types";
import { mockCatalogRepository } from "./mock";

/** Single replacement point for a real backend (e.g. Supabase) later. */
export function getCatalog(): CatalogRepository {
  return mockCatalogRepository;
}

export type { CatalogRepository } from "./types";
