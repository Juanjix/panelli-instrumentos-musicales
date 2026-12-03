"use client";

import { useMemo } from "react";
import type { CollectionRule } from "@/domain/types";
import { collectionProducts } from "@/lib/collections";
import { brandName } from "@/stores/catalog-store";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";
import { ProductCard } from "./product-card";

interface Props {
  rule: CollectionRule;
  /** Max items (home rails show 4). */
  limit?: number;
  /** Server-rendered seed list, kept until the demo catalogue differs. */
  children: React.ReactNode;
  listClassName: string;
  itemClassName?: string;
  sizes?: string;
  headingLevel?: "h2" | "h3";
}

/**
 * A product list that follows the effective demo catalogue. Items rendered
 * from local data are marked as already revealed so scroll animations never
 * leave them hidden.
 */
export function EffectiveProductList({ rule, limit, children, listClassName, itemClassName, sizes, headingLevel }: Props) {
  const { active, published } = useEffectiveCatalog();
  const items = useMemo(() => {
    if (!active) return null;
    const list = collectionProducts(published, rule);
    return limit ? list.slice(0, limit) : list;
  }, [active, published, rule, limit]);
  if (!items) return <>{children}</>;
  return (
    <ul className={listClassName}>
      {items.map((p) => (
        <li key={p.id} data-anim data-anim-done="" className={itemClassName}>
          <ProductCard product={p} brand={{ name: brandName(p.brandSlug) }} sizes={sizes} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
