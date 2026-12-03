import type { Metadata } from "next";
import { getCatalog } from "@/repositories";
import { Breadcrumbs } from "@/components/layout/page-header";
import { EffectiveProductExperience, LocalProductPage } from "@/components/product/effective-product";
import { ProductSpecs } from "@/components/product/product-specs";
import { ProductCard } from "@/components/catalog/product-card";

export async function generateStaticParams() {
  const products = await getCatalog().listProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/productos/[slug]">): Promise<Metadata> {
  const product = await getCatalog().getProductBySlug((await params).slug);
  return product ? { title: product.name, description: product.summary } : { title: "Producto" };
}

export default async function ProductPage({ params }: PageProps<"/productos/[slug]">) {
  const { slug } = await params;
  const catalog = getCatalog();
  const product = await catalog.getProductBySlug(slug);
  // Not in the seed: it may be a product created in this browser's demo admin.
  if (!product) return <LocalProductPage slug={slug} />;
  const [category, brands, related] = await Promise.all([
    catalog.getCategory(product.category),
    catalog.listBrands(),
    catalog.listRelated(product, 4),
  ]);
  const brandName = (s: string) => brands.find((b) => b.slug === s)?.name ?? "";
  const sub = category?.subcategories.find((s) => s.slug === product.subcategory);

  return (
    <div className="container-page">
      <div className="pt-6 pb-6 sm:pt-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            ...(category ? [{ label: category.name, href: `/categorias/${category.slug}` }] : []),
            ...(category && sub ? [{ label: sub.name, href: `/categorias/${category.slug}?sub=${sub.slug}` }] : []),
            { label: product.model },
          ]}
        />
      </div>

      <EffectiveProductExperience seed={product} seedBrand={brandName(product.brandSlug)} />

      <ProductSpecs brand={brandName(product.brandSlug)} model={product.model} specs={product.specs} />

      {related.length > 0 && (
        <section aria-labelledby="relacionados" className="mt-20 border-t border-ink pt-8">
          <h2 id="relacionados" className="font-display text-h2 font-semibold">
            También te puede interesar
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} brand={{ name: brandName(p.brandSlug) }} sizes="(min-width: 64rem) 22vw, 48vw" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
