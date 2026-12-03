import type {
  Brand,
  CatalogQuery,
  CatalogResult,
  Category,
  CategorySlug,
  FacetCount,
  Product,
  SortKey,
} from "@/domain/types";
import { totalStock } from "./format";

/* ------------------------------------------------------------------ */
/* URL <-> query                                                       */
/* ------------------------------------------------------------------ */

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "relevancia", label: "Relevancia" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
  { value: "novedades", label: "Novedades" },
];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function toPrice(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v.replace(/\D/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function toPage(v: string | undefined): number | undefined {
  if (!v || !/^\d{1,4}$/.test(v)) return undefined;
  const n = Number(v);
  return n > 1 ? n : undefined;
}

/** Results per catalogue page. The seed fits in one page; large imports paginate. */
export const PAGE_SIZE = 48;

export function parseCatalogParams(
  params: RawSearchParams,
  validCategories: readonly string[],
): CatalogQuery {
  const q = first(params.q)?.trim().slice(0, 80) || undefined;
  const cat = first(params.categoria);
  const sort = first(params.orden);
  const brands = (first(params.marca) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    q,
    category: cat && validCategories.includes(cat) ? (cat as CategorySlug) : undefined,
    subcategory: first(params.sub) || undefined,
    brands: brands.length ? brands : undefined,
    minPrice: toPrice(first(params.min)),
    maxPrice: toPrice(first(params.max)),
    inStockOnly: first(params.stock) === "1",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortKey) : "relevancia",
    page: toPage(first(params.pagina)),
  };
}

/** Serialises a query back into URL params (omits defaults). */
export function toSearchParams(query: CatalogQuery, omitCategory = false): URLSearchParams {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.category && !omitCategory) p.set("categoria", query.category);
  if (query.subcategory) p.set("sub", query.subcategory);
  if (query.brands?.length) p.set("marca", query.brands.join(","));
  if (query.minPrice) p.set("min", String(query.minPrice));
  if (query.maxPrice) p.set("max", String(query.maxPrice));
  if (query.inStockOnly) p.set("stock", "1");
  if (query.sort && query.sort !== "relevancia") p.set("orden", query.sort);
  if (query.page && query.page > 1) p.set("pagina", String(query.page));
  return p;
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

interface Lookup {
  categories: readonly Category[];
  brands: readonly Brand[];
}

function haystack(p: Product, lookup: Lookup): { strong: string; weak: string } {
  const cat = lookup.categories.find((c) => c.slug === p.category);
  const sub = cat?.subcategories.find((s) => s.slug === p.subcategory);
  const brand = lookup.brands.find((b) => b.slug === p.brandSlug);
  return {
    strong: normalize(`${p.name} ${p.model} ${brand?.name ?? ""} ${p.sku}`),
    weak: normalize(`${cat?.name ?? ""} ${sub?.name ?? ""} ${p.summary}`),
  };
}

function matchScore(p: Product, q: string, lookup: Lookup): number {
  const tokens = normalize(q).split(" ").filter(Boolean);
  if (!tokens.length) return 1;
  const { strong, weak } = haystack(p, lookup);
  let score = 0;
  for (const t of tokens) {
    // Allow simple Spanish plurals: "guitarras" matches "guitarra".
    const stem = t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t;
    if (strong.includes(stem)) score += 3;
    else if (weak.includes(stem)) score += 1;
    else return 0;
  }
  return score;
}

type Filter = Omit<CatalogQuery, "sort" | "q">;

function passes(p: Product, f: Filter, skip?: keyof Filter): boolean {
  if (skip !== "category" && f.category && p.category !== f.category) return false;
  if (skip !== "category" && f.subcategory && p.subcategory !== f.subcategory) return false;
  if (skip !== "brands" && f.brands?.length && !f.brands.includes(p.brandSlug)) return false;
  if (skip !== "minPrice" && f.minPrice && p.price < f.minPrice) return false;
  if (skip !== "minPrice" && f.maxPrice && p.price > f.maxPrice) return false;
  if (skip !== "inStockOnly" && f.inStockOnly && totalStock(p) <= 0) return false;
  return true;
}

function sortProducts(list: Product[], sort: SortKey, scores: Map<string, number>): Product[] {
  const byDate = (a: Product, b: Product) => b.addedAt.localeCompare(a.addedAt);
  switch (sort) {
    case "precio-asc":
      return list.sort((a, b) => a.price - b.price);
    case "precio-desc":
      return list.sort((a, b) => b.price - a.price);
    case "novedades":
      return list.sort(byDate);
    default:
      return list.sort((a, b) => {
        const s = (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0);
        if (s) return s;
        // Available products first, then curated, then newest.
        const avail = Number(totalStock(b) > 0) - Number(totalStock(a) > 0);
        if (avail) return avail;
        const curated = Number(b.featured) - Number(a.featured);
        return curated || byDate(a, b);
      });
  }
}

export function runCatalogQuery(
  all: readonly Product[],
  query: CatalogQuery,
  lookup: Lookup,
): CatalogResult {
  const scores = new Map<string, number>();
  const matched = all.filter((p) => {
    const s = query.q ? matchScore(p, query.q, lookup) : 1;
    scores.set(p.id, s);
    return s > 0;
  });

  const results = matched.filter((p) => passes(p, query));

  const count = <K extends string>(
    list: readonly Product[],
    key: (p: Product) => K,
    label: (k: K) => string,
  ): FacetCount[] => {
    const m = new Map<K, number>();
    for (const p of list) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
    return [...m.entries()]
      .map(([value, c]) => ({ value, label: label(value), count: c }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"));
  };

  const forCategories = matched.filter((p) => passes(p, query, "category"));
  const forBrands = matched.filter((p) => passes(p, query, "brands"));
  const forStock = matched.filter((p) => passes(p, query, "inStockOnly"));
  const forPrice = matched.filter((p) => passes(p, query, "minPrice"));
  const prices = forPrice.map((p) => p.price);

  const categoryOrder = lookup.categories.map((c) => c.slug as string);

  return {
    products: sortProducts([...results], query.sort ?? "relevancia", scores),
    total: results.length,
    facets: {
      categories: count(
        forCategories,
        (p) => p.category,
        (k) => lookup.categories.find((c) => c.slug === k)?.name ?? k,
      ).sort((a, b) => categoryOrder.indexOf(a.value) - categoryOrder.indexOf(b.value)),
      brands: count(
        forBrands,
        (p) => p.brandSlug,
        (k) => lookup.brands.find((b) => b.slug === k)?.name ?? k,
      ),
      inStock: forStock.filter((p) => totalStock(p) > 0).length,
      priceRange: {
        min: prices.length ? Math.min(...prices) : 0,
        max: prices.length ? Math.max(...prices) : 0,
      },
    },
  };
}
