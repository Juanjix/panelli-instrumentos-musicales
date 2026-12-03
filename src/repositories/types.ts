import type {
  Brand,
  CatalogQuery,
  CatalogResult,
  Category,
  CategorySlug,
  Collection,
  Product,
} from "@/domain/types";
import type { SkuIndex } from "@/domain/cart";

/**
 * Data-access contract for the storefront. Pages depend on this interface
 * only; the mock implementation can be replaced by a real backend later.
 */
export interface CatalogRepository {
  listCategories(): Promise<readonly (Category & { productCount: number })[]>;
  getCategory(slug: string): Promise<Category | null>;
  listBrands(): Promise<readonly (Brand & { productCount: number })[]>;
  getBrand(slug: string): Promise<Brand | null>;
  listProducts(): Promise<readonly Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  search(query: CatalogQuery): Promise<CatalogResult>;
  listRelated(product: Product, limit: number): Promise<readonly Product[]>;
  listCollections(): Promise<readonly (Collection & { productCount: number })[]>;
  getCollection(slug: string): Promise<{ collection: Collection; products: readonly Product[] } | null>;
  listBrandsInCategory(category: CategorySlug): Promise<readonly (Brand & { productCount: number })[]>;
  /** Every sellable SKU with its current price and stock (cart and checkout source of truth). */
  getSkuIndex(): Promise<SkuIndex>;
}
