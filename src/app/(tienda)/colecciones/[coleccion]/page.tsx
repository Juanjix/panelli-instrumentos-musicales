import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/repositories";
import { PageHeader } from "@/components/layout/page-header";
import { ProductCard } from "@/components/catalog/product-card";
import { EffectiveCount } from "@/components/catalog/effective-count";
import { EffectiveProductList } from "@/components/catalog/effective-product-list";

const GRID = "grid grid-cols-2 gap-x-4 gap-y-10 border-t border-ink pt-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4";

export async function generateStaticParams() {
  const collections = await getCatalog().listCollections();
  return collections.map((c) => ({ coleccion: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/colecciones/[coleccion]">): Promise<Metadata> {
  const data = await getCatalog().getCollection((await params).coleccion);
  return { title: data?.collection.title ?? "Colección" };
}

export default async function CollectionPage({ params }: PageProps<"/colecciones/[coleccion]">) {
  const { coleccion } = await params;
  const catalog = getCatalog();
  const [data, brands] = await Promise.all([catalog.getCollection(coleccion), catalog.listBrands()]);
  if (!data) notFound();
  return (
    <div className="container-taller">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Colecciones" }, { label: data.collection.title }]}
        title={data.collection.title}
        count={<EffectiveCount fallback={data.products.length} rule={data.collection.rule} />}
        description={data.collection.description}
      />
      <EffectiveProductList rule={data.collection.rule} listClassName={GRID} headingLevel="h2">
        <ul className={GRID}>
          {data.products.map((p, i) => (
            <li key={p.id}>
              <ProductCard
                product={p}
                priority={i < 4}
                headingLevel="h2"
                brand={{ name: brands.find((b) => b.slug === p.brandSlug)?.name ?? "" }}
              />
            </li>
          ))}
        </ul>
      </EffectiveProductList>
    </div>
  );
}
