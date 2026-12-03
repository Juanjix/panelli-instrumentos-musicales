/**
 * Domain model for the demo storefront.
 * Pure types: no framework or data-source imports, so a real backend can
 * implement the same contracts later.
 */

/** Whole Argentine pesos. Prices in this demo never carry cents. */
export type ARS = number;

export type CategorySlug =
  | "guitarras"
  | "bajos"
  | "amplificacion"
  | "pedales"
  | "bateria-percusion"
  | "teclados"
  | "audio"
  | "accesorios";

export interface Subcategory {
  slug: string;
  name: string;
}

export interface Category {
  slug: CategorySlug;
  name: string;
  /** Short label for compact navigation. */
  shortName: string;
  description: string;
  subcategories: readonly Subcategory[];
}

export interface Brand {
  slug: string;
  name: string;
}

/** A technical attribute. `null` means the data is not verified yet. */
export interface Spec {
  label: string;
  value: string | null;
}

/**
 * Visual asset reference. Every product image points to an entry in the
 * asset manifest, never to a loose URL.
 */
export type ArtKind =
  | "offset"
  | "singlecut"
  | "tele"
  | "doublecut"
  | "dreadnought"
  | "roundshoulder"
  | "classical"
  | "bass-p"
  | "bass-j"
  | "bass-sr"
  | "amp"
  | "pedal"
  | "multifx"
  | "cymbal"
  | "edrum"
  | "piano"
  | "keyboard"
  | "mic"
  | "interface"
  | "strings"
  | "sticks";

export type ArtView = "full" | "detail" | "head";

export interface FinishPalette {
  /** Main surface (body, tolex, enclosure). */
  primary: string;
  /** Second colour for sunbursts and accents. */
  secondary?: string;
  /** Pickguard, grille cloth or panel. */
  trim?: string;
}

export type ImageAsset =
  | {
      kind: "photo";
      id: string;
      src: string;
      width: number;
      height: number;
      alt: string;
    }
  | {
      kind: "illustration";
      id: string;
      art: ArtKind;
      view: ArtView;
      palette: FinishPalette;
      alt: string;
    };

/**
 * How a variant is represented in selectors, independent of its images:
 * swapping illustrations for photographs must not change the swatch.
 */
export interface VariantAppearance {
  /** Main swatch colour (hex). */
  swatch: string;
  /** Optional second colour, drawn as a burst for sunburst finishes. */
  swatchAccent?: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  /** Finish or option name as published by the manufacturer. */
  label: string;
  price: ARS;
  stock: number;
  images: readonly ImageAsset[];
  appearance?: VariantAppearance;
}

/**
 * Storefront visibility. `published` is the default when absent (seed data).
 * Drafts and archived products are not listed and cannot be bought.
 */
export type Publication = "published" | "draft" | "archived";

export interface Product {
  id: string;
  sku: string;
  slug: string;
  brandSlug: string;
  model: string;
  /** Full display name, e.g. "Fender Player II Stratocaster". */
  name: string;
  category: CategorySlug;
  subcategory: string;
  summary: string;
  price: ARS;
  stock: number;
  images: readonly ImageAsset[];
  specs: readonly Spec[];
  variants?: readonly ProductVariant[];
  /** Label for the variant selector, e.g. "Acabado". */
  variantLabel?: string;
  featured: boolean;
  newArrival: boolean;
  /** ISO date used for "Novedades" sorting. */
  addedAt: string;
  publication?: Publication;
}

export type StockLevel = "in" | "low" | "out";

export type CollectionRule =
  | { type: "flag"; flag: "featured" | "newArrival" }
  | { type: "manual"; productIds: readonly string[] }
  | { type: "priceAtLeast"; min: ARS }
  | { type: "categories"; categories: readonly CategorySlug[] };

export interface Collection {
  slug: string;
  title: string;
  description: string;
  rule: CollectionRule;
}

export type SortKey = "relevancia" | "precio-asc" | "precio-desc" | "novedades";

export interface CatalogQuery {
  q?: string;
  category?: CategorySlug;
  subcategory?: string;
  brands?: readonly string[];
  minPrice?: ARS;
  maxPrice?: ARS;
  inStockOnly?: boolean;
  sort?: SortKey;
  /** 1-based results page. */
  page?: number;
}

export interface FacetCount {
  value: string;
  label: string;
  count: number;
}

export interface CatalogResult {
  products: readonly Product[];
  total: number;
  facets: {
    categories: readonly FacetCount[];
    brands: readonly FacetCount[];
    inStock: number;
    priceRange: { min: ARS; max: ARS };
  };
}
