import type { CollectionRule, Product } from "@/domain/types";

/** Products matching a collection rule, in collection order. Pure. */
export function collectionProducts(all: readonly Product[], rule: CollectionRule): Product[] {
  switch (rule.type) {
    case "flag":
      return all.filter((p) => p[rule.flag]);
    case "manual":
      return rule.productIds.map((id) => all.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
    case "priceAtLeast":
      return all.filter((p) => p.price >= rule.min).sort((a, b) => b.price - a.price);
    case "categories":
      return all.filter((p) => (rule.categories as readonly string[]).includes(p.category));
  }
}
