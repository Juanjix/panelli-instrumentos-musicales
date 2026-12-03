import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalog } from "@/repositories";
import { PageHeader } from "@/components/layout/page-header";
import { EffectiveCount } from "@/components/catalog/effective-count";
import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-view";

export const metadata: Metadata = { title: "Catálogo" };

export default async function CatalogPage({ searchParams }: PageProps<"/productos">) {
  const total = (await getCatalog().listProducts()).length;
  return (
    <div className="container-taller">
      <PageHeader
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo" }]}
        title="Catálogo"
        count={<EffectiveCount fallback={total} />}
        description="Instrumentos, amplificación, audio y accesorios. Buscá, filtrá por marca, precio o disponibilidad y ordená los resultados."
      />
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogResults searchParams={searchParams} basePath="/productos" />
      </Suspense>
    </div>
  );
}
