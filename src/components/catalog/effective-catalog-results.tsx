"use client";

import { useMemo } from "react";
import type { CatalogQuery, Category } from "@/domain/types";
import { runCatalogQuery } from "@/lib/catalog";
import { taxonomy } from "@/stores/catalog-store";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";
import { CatalogResultsView } from "./catalog-results-view";

interface Props {
  query: CatalogQuery;
  basePath: string;
  category?: Category;
  /** Server-rendered seed results, shown until the demo catalogue differs. */
  children: React.ReactNode;
}

export function EffectiveCatalogResults({ query, basePath, category, children }: Props) {
  const { active, published } = useEffectiveCatalog();
  const result = useMemo(
    () => (active ? runCatalogQuery(published, query, taxonomy) : null),
    [active, published, query],
  );
  if (!result) return <>{children}</>;
  return (
    <CatalogResultsView
      result={result}
      query={query}
      basePath={basePath}
      category={category}
      categories={taxonomy.categories}
      brands={taxonomy.brands}
    />
  );
}
