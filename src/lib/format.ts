import type { ARS, Product, ProductVariant, StockLevel } from "@/domain/types";

const ars = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** "$ 2.390.000" — es-AR formatting, no cents. */
export function formatARS(value: ARS): string {
  return ars.format(value).replace(/ /g, " ");
}

const LOW_STOCK_THRESHOLD = 2;

export function stockLevel(stock: number): StockLevel {
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_THRESHOLD) return "low";
  return "in";
}

export function stockLabel(stock: number): string {
  if (stock <= 0) return "Sin stock";
  if (stock === 1) return "Última unidad";
  if (stock <= LOW_STOCK_THRESHOLD) return `Últimas ${stock} unidades`;
  return "En stock";
}

export function totalStock(product: Pick<Product, "stock" | "variants">): number {
  if (product.variants?.length) {
    return product.variants.reduce((sum: number, v: ProductVariant) => sum + v.stock, 0);
  }
  return product.stock;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
