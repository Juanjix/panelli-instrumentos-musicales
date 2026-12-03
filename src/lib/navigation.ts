import type { CategorySlug, ImageAsset } from "@/domain/types";
import { getCatalog } from "@/repositories";
import { menuCollections } from "@/data/mock/merchandising";
import { formatARS } from "./format";

export interface NavLink {
  label: string;
  href: string;
  count?: number;
}

export interface NavCategory {
  slug: CategorySlug;
  name: string;
  href: string;
  count: number;
  subcategories: NavLink[];
  brands: NavLink[];
  collections: NavLink[];
  featured: { title: string; brand: string; href: string; price: string; image: ImageAsset } | null;
}

/** Builds the mega-menu tree from the repository. Only implemented routes. */
export async function getNavigation(): Promise<NavCategory[]> {
  const catalog = getCatalog();
  const [categories, products, brands, collections] = await Promise.all([
    catalog.listCategories(),
    catalog.listProducts(),
    catalog.listBrands(),
    catalog.listCollections(),
  ]);

  return Promise.all(
    categories
      .filter((c) => c.productCount > 0)
      .map(async (c) => {
        const inCat = products.filter((p) => p.category === c.slug);
        const catBrands = await catalog.listBrandsInCategory(c.slug);
        const featuredProduct =
          inCat.find((p) => p.featured) ?? inCat.find((p) => p.newArrival) ?? inCat[0];
        const image = featuredProduct?.images[0];
        return {
          slug: c.slug,
          name: c.name,
          href: `/categorias/${c.slug}`,
          count: c.productCount,
          subcategories: c.subcategories
            .map((s) => ({
              label: s.name,
              href: `/categorias/${c.slug}?sub=${s.slug}`,
              count: inCat.filter((p) => p.subcategory === s.slug).length,
            }))
            .filter((s) => s.count > 0),
          brands: catBrands.map((b) => ({
            label: b.name,
            href: `/categorias/${c.slug}?marca=${b.slug}`,
            count: b.productCount,
          })),
          collections: (menuCollections[c.slug] ?? [])
            .map((slug) => collections.find((col) => col.slug === slug))
            .filter((col): col is NonNullable<typeof col> => Boolean(col))
            .map((col) => ({ label: col.title, href: `/colecciones/${col.slug}`, count: col.productCount })),
          featured:
            featuredProduct && image
              ? {
                  title: featuredProduct.model,
                  brand: brands.find((b) => b.slug === featuredProduct.brandSlug)?.name ?? "",
                  href: `/productos/${featuredProduct.slug}`,
                  price: formatARS(featuredProduct.price),
                  image,
                }
              : null,
        };
      }),
  );
}
