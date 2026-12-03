/**
 * Effective demo catalogue: immutable seed + browser-local overlay.
 *
 * Pure and framework-free. The overlay stores complete product records for
 * every product the admin created or changed; the effective catalogue is the
 * seed with those records applied (same id replaces, new id appends).
 *
 * Inventory rules (also applied on every save):
 * - Products with variants are managed per variant SKU. The parent `stock`
 *   is always the sum of variant stock and the parent `price` is the lowest
 *   variant price, so parent and variants can never contradict each other.
 * - Only `published` products are listed and purchasable.
 */
import type {
  ArtKind,
  ArtView,
  Brand,
  Category,
  CategorySlug,
  FinishPalette,
  ImageAsset,
  Product,
  ProductVariant,
  Publication,
  Spec,
} from "./types.ts";

export interface Taxonomy {
  categories: readonly Category[];
  brands: readonly Brand[];
}

export const PUBLICATIONS: readonly Publication[] = ["published", "draft", "archived"];
export const PUBLICATION_LABEL: Record<Publication, string> = {
  published: "Publicado",
  draft: "Borrador",
  archived: "Archivado",
};

export const ART_KINDS: readonly ArtKind[] = [
  "offset",
  "singlecut",
  "tele",
  "doublecut",
  "dreadnought",
  "roundshoulder",
  "classical",
  "bass-p",
  "bass-j",
  "bass-sr",
  "amp",
  "pedal",
  "multifx",
  "cymbal",
  "edrum",
  "piano",
  "keyboard",
  "mic",
  "interface",
  "strings",
  "sticks",
];
const ART_VIEWS: readonly ArtView[] = ["full", "detail", "head"];

/** Default temporary illustration per category, for products created in the admin or by import. */
export const DEFAULT_ART: Record<CategorySlug, ArtKind> = {
  guitarras: "offset",
  bajos: "bass-p",
  amplificacion: "amp",
  pedales: "pedal",
  "bateria-percusion": "cymbal",
  teclados: "keyboard",
  audio: "interface",
  accesorios: "strings",
};
export const NEUTRAL_PALETTE: FinishPalette = { primary: "#8A857A", trim: "#EDEAE1" };

export const isPublished = (p: Pick<Product, "publication">) => (p.publication ?? "published") === "published";
export const publicationOf = (p: Pick<Product, "publication">): Publication => p.publication ?? "published";

export const isSafeInt = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);
export const isPrice = (n: unknown): n is number => isSafeInt(n) && n > 0;
export const isStock = (n: unknown): n is number => isSafeInt(n) && n >= 0;

/** Applies the parent/variant inventory rule. Returns a new object. */
export function normalizeProduct(p: Product): Product {
  if (!p.variants?.length) return { ...p, variants: undefined, variantLabel: undefined };
  const stock = p.variants.reduce((s, v) => s + v.stock, 0);
  const price = Math.min(...p.variants.map((v) => v.price));
  return { ...p, stock, price };
}

/** Every SKU a product owns (variant SKUs, or its own when it has none). */
export function skusOf(p: Product): string[] {
  return p.variants?.length ? p.variants.map((v) => v.sku) : [p.sku];
}

export function mergeCatalog(seed: readonly Product[], overlay: readonly Product[]): Product[] {
  const byId = new Map(overlay.map((p) => [p.id, p]));
  const merged = seed.map((p) => byId.get(p.id) ?? p);
  const seedIds = new Set(seed.map((p) => p.id));
  for (const p of overlay) if (!seedIds.has(p.id)) merged.push(p);
  return merged;
}

/* ------------------------------------------------------------------ */
/* Runtime validation of stored data                                   */
/* ------------------------------------------------------------------ */

const str = (v: unknown): v is string => typeof v === "string";
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const HEX = /^#[0-9a-fA-F]{6}$/;

function parseImage(x: unknown): ImageAsset | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (!nonEmpty(o.id) || !str(o.alt)) return null;
  if (o.kind === "illustration") {
    const pal = o.palette as Record<string, unknown> | undefined;
    if (!ART_KINDS.includes(o.art as ArtKind) || !ART_VIEWS.includes(o.view as ArtView)) return null;
    if (!pal || !HEX.test(String(pal.primary))) return null;
    for (const k of ["secondary", "trim"] as const) if (pal[k] !== undefined && !HEX.test(String(pal[k]))) return null;
    const palette: FinishPalette = { primary: String(pal.primary) };
    if (pal.secondary) palette.secondary = String(pal.secondary);
    if (pal.trim) palette.trim = String(pal.trim);
    return { kind: "illustration", id: o.id, art: o.art as ArtKind, view: o.view as ArtView, palette, alt: o.alt };
  }
  if (o.kind === "photo") {
    // Only same-origin paths: the asset manifest never points to loose remote URLs.
    if (!str(o.src) || !o.src.startsWith("/") || o.src.startsWith("//")) return null;
    if (!isPrice(o.width) || !isPrice(o.height)) return null;
    return { kind: "photo", id: o.id, src: o.src, width: o.width, height: o.height, alt: o.alt };
  }
  return null;
}

function parseVariant(x: unknown): ProductVariant | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (!nonEmpty(o.id) || !nonEmpty(o.sku) || !nonEmpty(o.label) || !isPrice(o.price) || !isStock(o.stock)) return null;
  if (!Array.isArray(o.images)) return null;
  const images = o.images.map(parseImage);
  if (images.some((i) => !i)) return null;
  const v: ProductVariant = {
    id: o.id,
    sku: o.sku,
    label: o.label,
    price: o.price,
    stock: o.stock,
    images: images as ImageAsset[],
  };
  const a = o.appearance as Record<string, unknown> | undefined;
  if (a) {
    if (!HEX.test(String(a.swatch)) || (a.swatchAccent !== undefined && !HEX.test(String(a.swatchAccent)))) return null;
    v.appearance = { swatch: String(a.swatch), ...(a.swatchAccent ? { swatchAccent: String(a.swatchAccent) } : {}) };
  }
  return v;
}

/**
 * Validates one product read from storage against the taxonomy.
 * Returns null for anything malformed instead of throwing.
 */
export function parseStoredProduct(x: unknown, taxonomy: Taxonomy): Product | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  for (const k of ["id", "sku", "slug", "brandSlug", "model", "name", "category", "subcategory", "addedAt"]) {
    if (!nonEmpty(o[k])) return null;
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(o.slug))) return null;
  if (!str(o.summary) || !isPrice(o.price) || !isStock(o.stock)) return null;
  if (typeof o.featured !== "boolean" || typeof o.newArrival !== "boolean") return null;
  if (o.publication !== undefined && !PUBLICATIONS.includes(o.publication as Publication)) return null;
  const category = taxonomy.categories.find((c) => c.slug === o.category);
  if (!category || !category.subcategories.some((s) => s.slug === o.subcategory)) return null;
  if (!taxonomy.brands.some((b) => b.slug === o.brandSlug)) return null;
  if (!Array.isArray(o.images) || !Array.isArray(o.specs)) return null;
  const images = o.images.map(parseImage);
  if (images.some((i) => !i)) return null;
  const specs: Spec[] = [];
  for (const s of o.specs) {
    const so = s as Record<string, unknown> | null;
    if (!so || !nonEmpty(so.label) || !(so.value === null || str(so.value))) return null;
    specs.push({ label: so.label, value: so.value as string | null });
  }
  let variants: ProductVariant[] | undefined;
  if (o.variants !== undefined) {
    if (!Array.isArray(o.variants)) return null;
    variants = [];
    for (const v of o.variants) {
      const pv = parseVariant(v);
      if (!pv) return null;
      variants.push(pv);
    }
    if (new Set(variants.map((v) => v.sku)).size !== variants.length) return null;
    if (variants.length === 0) variants = undefined;
  }
  const product: Product = {
    id: String(o.id),
    sku: String(o.sku),
    slug: String(o.slug),
    brandSlug: String(o.brandSlug),
    model: String(o.model),
    name: String(o.name),
    category: category.slug,
    subcategory: String(o.subcategory),
    summary: o.summary,
    price: o.price,
    stock: o.stock,
    images: images as ImageAsset[],
    specs,
    variants,
    variantLabel: variants && nonEmpty(o.variantLabel) ? o.variantLabel : variants ? "Opción" : undefined,
    featured: o.featured,
    newArrival: o.newArrival,
    addedAt: String(o.addedAt),
    publication: (o.publication as Publication | undefined) ?? "published",
  };
  return normalizeProduct(product);
}

/**
 * Validates an overlay against the seed: drops malformed records and any
 * record whose slug or SKUs collide with another product. Never throws.
 */
export function sanitizeOverlay(
  input: unknown,
  seed: readonly Product[],
  taxonomy: Taxonomy,
): { products: Product[]; dropped: number } {
  if (!Array.isArray(input)) return { products: [], dropped: 0 };
  const accepted: Product[] = [];
  let dropped = 0;
  const seen = new Set<string>();
  for (const raw of input) {
    const p = parseStoredProduct(raw, taxonomy);
    if (!p || seen.has(p.id)) {
      dropped++;
      continue;
    }
    seen.add(p.id);
    accepted.push(p);
  }
  // Global uniqueness of slugs and SKUs across the effective catalogue,
  // checked incrementally (linear in catalogue size).
  const overriding = new Set(accepted.map((p) => p.id));
  const slugs = new Set<string>();
  const skus = new Set<string>();
  for (const p of seed) {
    if (overriding.has(p.id)) continue;
    slugs.add(p.slug);
    for (const s of skusOf(p)) skus.add(s.toUpperCase());
  }
  const result: Product[] = [];
  for (const p of accepted) {
    const own = skusOf(p).map((s) => s.toUpperCase());
    if (slugs.has(p.slug) || own.some((s) => skus.has(s))) {
      dropped++;
      continue;
    }
    slugs.add(p.slug);
    for (const s of own) skus.add(s);
    result.push(p);
  }
  return { products: result, dropped };
}

export function findConflicts(products: readonly Product[]): string[] {
  const issues: string[] = [];
  const slugs = new Map<string, string>();
  const skus = new Map<string, string>();
  for (const p of products) {
    if (slugs.has(p.slug)) issues.push(`slug:${p.slug}`);
    slugs.set(p.slug, p.id);
    for (const sku of skusOf(p)) {
      if (skus.has(sku.toUpperCase())) issues.push(`sku:${sku}`);
      skus.set(sku.toUpperCase(), p.id);
    }
  }
  return issues;
}

/* ------------------------------------------------------------------ */
/* Editing helpers                                                     */
/* ------------------------------------------------------------------ */

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  const root = slugify(base) || "producto";
  if (!taken.has(root)) return root;
  for (let i = 2; ; i++) if (!taken.has(`${root}-${i}`)) return `${root}-${i}`;
}

/** Stable id for products created locally, derived from their first SKU. */
export function localProductId(sku: string, taken: ReadonlySet<string>): string {
  const root = `loc-${slugify(sku) || "sku"}`;
  if (!taken.has(root)) return root;
  for (let i = 2; ; i++) if (!taken.has(`${root}-${i}`)) return `${root}-${i}`;
}

export function placeholderImages(id: string, name: string, category: CategorySlug): ImageAsset[] {
  return [
    {
      kind: "illustration",
      id: `${id}-full`,
      art: DEFAULT_ART[category],
      view: "full",
      palette: NEUTRAL_PALETTE,
      alt: `Ilustración temporal de ${name}`,
    },
  ];
}

export type FieldErrors = Partial<Record<string, string>>;

/**
 * Validates a product the admin wants to save against the effective
 * catalogue (minus the product's own previous version).
 */
export function validateProduct(p: Product, others: readonly Product[], taxonomy: Taxonomy): FieldErrors {
  const e: FieldErrors = {};
  if (!p.name.trim()) e.name = "Ingresá el nombre del producto.";
  if (!p.model.trim()) e.model = "Ingresá el modelo.";
  if (!taxonomy.brands.some((b) => b.slug === p.brandSlug)) e.brandSlug = "Elegí una marca de la lista.";
  const cat = taxonomy.categories.find((c) => c.slug === p.category);
  if (!cat) e.category = "Elegí una categoría.";
  else if (!cat.subcategories.some((s) => s.slug === p.subcategory)) e.subcategory = "Elegí una subcategoría de esa categoría.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) e.slug = "El identificador web solo admite minúsculas, números y guiones.";
  else if (others.some((o) => o.slug === p.slug)) e.slug = "Ya hay otro producto con ese identificador web.";
  if (others.some((o) => o.id === p.id)) e.id = "Ya existe un producto con ese identificador.";

  const taken = new Set(others.flatMap(skusOf).map((s) => s.toUpperCase()));
  const skuOk = (sku: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/.test(sku);
  if (p.variants?.length) {
    const own = new Set<string>();
    p.variants.forEach((v, i) => {
      const k = `variants.${i}`;
      if (!v.label.trim()) e[`${k}.label`] = "Ingresá el nombre de la variante.";
      if (!skuOk(v.sku)) e[`${k}.sku`] = "SKU inválido: letras, números, punto, guion o guion bajo (2 a 40).";
      else if (taken.has(v.sku.toUpperCase())) e[`${k}.sku`] = "Ese SKU ya lo usa otro producto.";
      else if (own.has(v.sku.toUpperCase())) e[`${k}.sku`] = "SKU repetido entre variantes.";
      own.add(v.sku.toUpperCase());
      if (!isPrice(v.price)) e[`${k}.price`] = "Precio en pesos enteros, mayor a cero.";
      if (!isStock(v.stock)) e[`${k}.stock`] = "Stock entero, cero o más.";
    });
  } else {
    if (!skuOk(p.sku)) e.sku = "SKU inválido: letras, números, punto, guion o guion bajo (2 a 40).";
    else if (taken.has(p.sku.toUpperCase())) e.sku = "Ese SKU ya lo usa otro producto.";
    if (!isPrice(p.price)) e.price = "Precio en pesos enteros, mayor a cero.";
    if (!isStock(p.stock)) e.stock = "Stock entero, cero o más.";
  }
  if (!p.images.length) e.images = "El producto necesita al menos una imagen o ilustración.";
  return e;
}

/** One SKU-level change from the inventory screen or an import. */
export interface SkuChange {
  sku: string;
  price?: number;
  stock?: number;
}

/**
 * Applies SKU-level price/stock changes to the effective catalogue and
 * returns only the products that changed (normalized).
 */
export function applySkuChanges(effective: readonly Product[], changes: readonly SkuChange[]): Product[] {
  const bySku = new Map(changes.map((c) => [c.sku.toUpperCase(), c]));
  const changed: Product[] = [];
  for (const p of effective) {
    let touched = false;
    let next: Product;
    if (p.variants?.length) {
      const variants = p.variants.map((v) => {
        const c = bySku.get(v.sku.toUpperCase());
        if (!c) return v;
        const nv = { ...v, price: c.price ?? v.price, stock: c.stock ?? v.stock };
        if (nv.price !== v.price || nv.stock !== v.stock) touched = true;
        return nv;
      });
      next = { ...p, variants };
    } else {
      const c = bySku.get(p.sku.toUpperCase());
      next = c ? { ...p, price: c.price ?? p.price, stock: c.stock ?? p.stock } : p;
      touched = !!c && (next.price !== p.price || next.stock !== p.stock);
    }
    if (touched) changed.push(normalizeProduct(next));
  }
  return changed;
}

/** Replaces or adds products in an overlay (by id). */
export function upsertOverlay(overlay: readonly Product[], products: readonly Product[]): Product[] {
  const byId = new Map(overlay.map((p) => [p.id, p]));
  for (const p of products) byId.set(p.id, normalizeProduct(p));
  return [...byId.values()];
}

export type StockLevelFilter = "all" | "in" | "low" | "out";
export const LOW_STOCK = 2;
