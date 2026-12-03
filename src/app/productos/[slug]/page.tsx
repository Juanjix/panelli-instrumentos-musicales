import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/repositories";
import { Breadcrumbs } from "@/components/layout/page-header";
import { ProductExperience } from "@/components/product/product-experience";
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
  if (!product) notFound();
  const [category, brands, related] = await Promise.all([
    catalog.getCategory(product.category),
    catalog.listBrands(),
    catalog.listRelated(product, 4),
  ]);
  const brandName = (s: string) => brands.find((b) => b.slug === s)?.name ?? "";
  const sub = category?.subcategories.find((s) => s.slug === product.subcategory);

  return (
    <div className="container-taller">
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

      <ProductExperience product={product} brandName={brandName(product.brandSlug)} />

      <section aria-labelledby="caracteristicas" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-4">
          <h2 id="caracteristicas" className="font-serif text-h2">
            Características
          </h2>
          <p className="mt-4 max-w-[38ch] text-[0.875rem] leading-relaxed text-stone">
            Solo publicamos datos verificados. Lo que falta se completará con la ficha oficial del fabricante.
          </p>
        </div>
        <dl className="border-t border-rule lg:col-span-7 lg:col-start-6 lg:border-t-0">
          {[
            { label: "Marca", value: brandName(product.brandSlug) },
            { label: "Modelo", value: product.model },
            ...product.specs,
          ].map((s) => (
            <div key={s.label} className="grid grid-cols-[minmax(8rem,40%)_1fr] gap-4 border-b border-rule py-3.5 text-[0.9375rem]">
              <dt className="text-stone">{s.label}</dt>
              <dd className={s.value ? "" : "text-stone italic"}>{s.value ?? "Dato no disponible"}</dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="relacionados" className="mt-20 border-t border-ink pt-8">
          <h2 id="relacionados" className="font-serif text-h2">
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
