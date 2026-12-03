import type { Collection, CollectionRule, Product } from "@/domain/types";
import { products } from "@/data/mock/products";
import { brands, categories } from "@/data/mock/taxonomy";
import { collections, COLLECTION_MIN_PRODUCTS } from "@/data/mock/merchandising";
import { runCatalogQuery } from "@/lib/catalog";
import { collectionProducts } from "@/lib/collections";
import { buildSkuIndex } from "@/domain/cart";
import type { CatalogRepository } from "./types";

const all: readonly Product[] = products;
const lookup = { categories, brands };

const applyRule = (rule: CollectionRule) => collectionProducts(all, rule);

const countBy = (pred: (p: Product) => boolean) => all.filter(pred).length;

const brandName = (slug: string) => brands.find((b) => b.slug === slug)?.name ?? "";
const skuIndex = buildSkuIndex(all, brandName);

export const mockCatalogRepository: CatalogRepository = {
  async getSkuIndex() {
    return skuIndex;
  },
  async listCategories() {
    return categories.map((c) => ({ ...c, productCount: countBy((p) => p.category === c.slug) }));
  },
  async getCategory(slug) {
    return categories.find((c) => c.slug === slug) ?? null;
  },
  async listBrands() {
    return brands
      .map((b) => ({ ...b, productCount: countBy((p) => p.brandSlug === b.slug) }))
      .filter((b) => b.productCount > 0);
  },
  async getBrand(slug) {
    return brands.find((b) => b.slug === slug) ?? null;
  },
  async listBrandsInCategory(category) {
    return brands
      .map((b) => ({
        ...b,
        productCount: countBy((p) => p.brandSlug === b.slug && p.category === category),
      }))
      .filter((b) => b.productCount > 0);
  },
  async listProducts() {
    return all;
  },
  async getProductBySlug(slug) {
    return all.find((p) => p.slug === slug) ?? null;
  },
  async search(query) {
    return runCatalogQuery(all, query, lookup);
  },
  async listRelated(product, limit) {
    const score = (p: Product) =>
      (p.subcategory === product.subcategory ? 3 : 0) +
      (p.category === product.category ? 2 : 0) +
      (p.brandSlug === product.brandSlug ? 1 : 0);
    return all
      .filter((p) => p.id !== product.id && score(p) > 0)
      .sort((a, b) => score(b) - score(a) || a.price - b.price)
      .slice(0, limit);
  },
  async listCollections() {
    return (collections as readonly Collection[])
      .map((c) => ({ ...c, productCount: applyRule(c.rule).length }))
      .filter((c) => c.productCount >= COLLECTION_MIN_PRODUCTS);
  },
  async getCollection(slug) {
    const collection = (collections as readonly Collection[]).find((c) => c.slug === slug);
    if (!collection) return null;
    const list = applyRule(collection.rule);
    if (list.length < COLLECTION_MIN_PRODUCTS) return null;
    return { collection, products: list };
  },
};
