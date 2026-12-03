"use client";

import type { Product } from "@/domain/types";
import { isPublished } from "@/domain/catalog";
import { brandName } from "@/stores/catalog-store";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";
import { Breadcrumbs } from "@/components/layout/page-header";
import { NotFoundContent } from "@/components/layout/not-found-content";
import { ProductExperience } from "./product-experience";
import { ProductSpecs } from "./product-specs";

/**
 * Seed product page: the server renders the seed; after hydration the
 * purchase block follows the effective demo catalogue (price, stock,
 * variants, publication).
 */
export function EffectiveProductExperience({ seed, seedBrand }: { seed: Product; seedBrand: string }) {
  const { hydrated, all } = useEffectiveCatalog();
  const product = (hydrated && all.find((p) => p.id === seed.id)) || seed;
  return (
    <ProductExperience
      product={product}
      brandName={product === seed ? seedBrand : brandName(product.brandSlug)}
      unavailable={!isPublished(product)}
    />
  );
}

/**
 * Product created in the admin of this browser: its URL is not known to
 * the server, so the page is resolved here from the effective catalogue.
 */
export function LocalProductPage({ slug }: { slug: string }) {
  const { hydrated, all } = useEffectiveCatalog();
  if (!hydrated) {
    return (
      <div className="container-taller py-16" aria-busy="true">
        <p className="text-stone">Cargando producto…</p>
      </div>
    );
  }
  const product = all.find((p) => p.slug === slug);
  if (!product) return <NotFoundContent />;
  const brand = brandName(product.brandSlug);
  return (
    <div className="container-taller" data-testid="local-product">
      <div className="pt-6 pb-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: "Catálogo", href: "/productos" },
            { label: product.model },
          ]}
        />
      </div>
      <ProductExperience product={product} brandName={brand} unavailable={!isPublished(product)} />
      <p className="mt-6 text-[0.8125rem] text-stone">
        Producto cargado en la administración de esta demo. Solo existe en este navegador.
      </p>
      <ProductSpecs brand={brand} model={product.model} specs={product.specs} />
    </div>
  );
}
