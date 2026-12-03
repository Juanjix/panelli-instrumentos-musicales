import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCatalog } from "@/repositories";
import { PageHeader } from "@/components/layout/page-header";
import { EffectiveCount } from "@/components/catalog/effective-count";
import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-view";

export async function generateStaticParams() {
  const categories = await getCatalog().listCategories();
  return categories.map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/categorias/[categoria]">): Promise<Metadata> {
  const category = await getCatalog().getCategory((await params).categoria);
  return { title: category?.name ?? "Categoría" };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categorias/[categoria]">) {
  const { categoria } = await params;
  const catalog = getCatalog();
  const category = await catalog.getCategory(categoria);
  if (!category) notFound();
  const count = (await catalog.listCategories()).find((c) => c.slug === category.slug)?.productCount ?? 0;
  return (
    <div className="container-taller">
      <PageHeader
        crumbs={[
          { label: "Inicio", href: "/" },
          { label: "Catálogo", href: "/productos" },
          { label: category.name },
        ]}
        title={category.name}
        count={<EffectiveCount fallback={count} category={category.slug} />}
        description={`${category.description} Precios y stock de demostración.`}
      />
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogResults searchParams={searchParams} basePath={`/categorias/${category.slug}`} category={category} />
      </Suspense>
    </div>
  );
}
