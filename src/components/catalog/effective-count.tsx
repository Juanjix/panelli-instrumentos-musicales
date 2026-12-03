"use client";

import type { CategorySlug, CollectionRule } from "@/domain/types";
import { collectionProducts } from "@/lib/collections";
import { useEffectiveCatalog } from "@/stores/use-effective-catalog";

/** Product count that follows the effective demo catalogue after hydration. */
export function EffectiveCount({
  fallback,
  category,
  rule,
  pad = false,
}: {
  pad?: boolean;
  fallback: number;
  category?: CategorySlug;
  rule?: CollectionRule;
}) {
  const { active, published } = useEffectiveCatalog();
  let n = fallback;
  if (active) {
    const list = rule ? collectionProducts(published, rule) : published;
    n = category ? list.filter((p) => p.category === category).length : list.length;
  }
  return <>{pad ? String(n).padStart(2, "0") : n}</>;
}
