import type { CatalogQuery, Category } from "@/domain/types";
import { getCatalog } from "@/repositories";
import { parseCatalogParams, type RawSearchParams } from "@/lib/catalog";
import { CatalogResultsView } from "./catalog-results-view";
import { EffectiveCatalogResults } from "./effective-catalog-results";

interface Props {
  searchParams: Promise<RawSearchParams>;
  basePath: string;
  category?: Category;
}

/**
 * Catalogue results. Reads searchParams, so it must render inside <Suspense>.
 * The server renders the seed catalogue; in the browser the results are
 * recomputed from the effective demo catalogue when the admin changed it.
 */
export async function CatalogResults({ searchParams, basePath, category }: Props) {
  const catalog = getCatalog();
  const [raw, categories, brands] = await Promise.all([searchParams, catalog.listCategories(), catalog.listBrands()]);
  const parsed = parseCatalogParams(raw, categories.map((c) => c.slug));
  const query: CatalogQuery = category
    ? {
        ...parsed,
        category: category.slug,
        subcategory: category.subcategories.some((s) => s.slug === parsed.subcategory) ? parsed.subcategory : undefined,
      }
    : parsed;
  const result = await catalog.search(query);
  const lite = categories.map(({ slug, name, subcategories }) => ({ slug, name, subcategories }));
  const brandList = brands.map(({ slug, name }) => ({ slug, name }));
  return (
    <EffectiveCatalogResults query={query} basePath={basePath} category={category}>
      <CatalogResultsView
        result={result}
        query={query}
        basePath={basePath}
        category={category}
        categories={lite}
        brands={brandList}
      />
    </EffectiveCatalogResults>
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
