import Link from "next/link";
import { X } from "lucide-react";
import type { CatalogQuery, Category } from "@/domain/types";
import { getCatalog } from "@/repositories";
import { parseCatalogParams, toSearchParams, type RawSearchParams } from "@/lib/catalog";
import { formatARS } from "@/lib/format";
import { ProductCard } from "./product-card";
import { FilterDrawer, FilterPanel, SortSelect } from "./filter-panel";

interface Props {
  searchParams: Promise<RawSearchParams>;
  basePath: string;
  category?: Category;
}

const href = (basePath: string, q: CatalogQuery, fixed: boolean) => {
  const s = toSearchParams(q, fixed).toString();
  return s ? `${basePath}?${s}` : basePath;
};

/** Catalogue results. Reads searchParams, so it must render inside <Suspense>. */
export async function CatalogResults({ searchParams, basePath, category }: Props) {
  const catalog = getCatalog();
  const [raw, categories, brands] = await Promise.all([
    searchParams,
    catalog.listCategories(),
    catalog.listBrands(),
  ]);
  const fixed = Boolean(category);
  const parsed = parseCatalogParams(raw, categories.map((c) => c.slug));
  const query: CatalogQuery = category
    ? {
        ...parsed,
        category: category.slug,
        subcategory: category.subcategories.some((s) => s.slug === parsed.subcategory) ? parsed.subcategory : undefined,
      }
    : parsed;
  const result = await catalog.search(query);
  const brandName = (slug: string) => brands.find((b) => b.slug === slug)?.name ?? slug;
  const currentCat = categories.find((c) => c.slug === query.category);

  const chips: { label: string; href: string }[] = [];
  if (query.q) chips.push({ label: `«${query.q}»`, href: href(basePath, { ...query, q: undefined }, fixed) });
  if (!fixed && currentCat)
    chips.push({ label: currentCat.name, href: href(basePath, { ...query, category: undefined, subcategory: undefined }, fixed) });
  if (query.subcategory && currentCat) {
    const sub = currentCat.subcategories.find((s) => s.slug === query.subcategory);
    if (sub) chips.push({ label: sub.name, href: href(basePath, { ...query, subcategory: undefined }, fixed) });
  }
  for (const b of query.brands ?? [])
    chips.push({
      label: brandName(b),
      href: href(basePath, { ...query, brands: query.brands?.filter((x) => x !== b) }, fixed),
    });
  if (query.minPrice || query.maxPrice)
    chips.push({
      label: `${query.minPrice ? formatARS(query.minPrice) : "$ 0"} – ${query.maxPrice ? formatARS(query.maxPrice) : "más"}`,
      href: href(basePath, { ...query, minPrice: undefined, maxPrice: undefined }, fixed),
    });
  if (query.inStockOnly) chips.push({ label: "Con stock", href: href(basePath, { ...query, inStockOnly: false }, fixed) });

  const clearHref = href(basePath, { sort: query.sort }, fixed);
  const panelProps = { basePath, query, facets: result.facets, fixedCategory: fixed };

  return (
    <>
      {category && category.subcategories.length > 1 && (
        <nav aria-label={`Tipos de ${category.name.toLowerCase()}`} className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <ul className="flex min-w-max gap-7 border-b border-ink text-[0.9375rem]">
            {[{ slug: undefined, name: "Todas" }, ...category.subcategories].map((s) => {
              const active = query.subcategory === s.slug;
              return (
                <li key={s.slug ?? "todas"}>
                  <Link
                    href={href(basePath, { ...query, subcategory: s.slug }, fixed)}
                    aria-current={active ? "page" : undefined}
                    className={`-mb-px flex min-h-12 items-center border-b-2 ${active ? "border-copper font-medium" : "border-transparent hover:border-rule"}`}
                  >
                    {s.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4">
        <p className="text-[0.9375rem]" aria-live="polite">
          <span className="font-mono tabular">{result.total}</span> {result.total === 1 ? "producto" : "productos"}
          {query.q && (
            <span className="text-stone">
              {" "}
              para «{query.q}»
            </span>
          )}
        </p>
        <div className="flex items-center gap-3">
          <FilterDrawer {...panelProps} total={result.total} activeCount={chips.length} />
          <div className="hidden lg:block">
            <SortSelect basePath={basePath} query={query} fixedCategory={fixed} id="orden" />
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 py-4">
          <span className="sr-only">Filtros activos:</span>
          {chips.map((c) => (
            <Link
              key={c.href + c.label}
              href={c.href}
              scroll={false}
              className="inline-flex min-h-9 items-center gap-2 border border-ink px-3 text-[0.8125rem] hover:bg-ink hover:text-paper"
              aria-label={`Quitar filtro ${c.label}`}
            >
              {c.label}
              <X aria-hidden className="size-3.5" strokeWidth={1.8} />
            </Link>
          ))}
          <Link href={clearHref} scroll={false} className="ml-2 min-h-9 content-center text-[0.8125rem] text-copper-text underline underline-offset-4">
            Limpiar filtros
          </Link>
        </div>
      )}

      <div className="grid gap-10 pt-6 lg:grid-cols-[14rem_1fr] lg:gap-12 xl:grid-cols-[15rem_1fr]">
        <aside aria-label="Filtros" className="hidden lg:block">
          <FilterPanel {...panelProps} idPrefix="d" />
        </aside>
        <div>
          {result.products.length ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
              {result.products.map((p, i) => (
                <li key={p.id}>
                  <ProductCard
                    product={p}
                    brand={{ name: brandName(p.brandSlug) }}
                    priority={i < 3}
                    headingLevel="h2"
                    sizes="(min-width: 96rem) 20vw, (min-width: 64rem) 24vw, (min-width: 48rem) 30vw, 48vw"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-t border-ink py-14">
              <p className="font-serif text-h2">No encontramos productos con estos filtros.</p>
              <p className="mt-4 max-w-[48ch] text-stone">
                Probá con otra marca, ampliá el rango de precio o buscá por categoría.
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <Link href={clearHref} className="inline-flex min-h-12 items-center bg-ink px-6 text-[0.9375rem] font-medium text-paper">
                  Limpiar filtros
                </Link>
                <Link href="/productos" className="inline-flex min-h-12 items-center border-b border-copper text-[0.9375rem]">
                  Ver todo el catálogo
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function CatalogSkeleton() {
  return (
    <div aria-hidden className="animate-pulse pt-6">
      <div className="h-12 border-b border-rule" />
      <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-3 lg:ml-[17rem]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-[4/5] bg-ivory" />
        ))}
      </div>
    </div>
  );
}
