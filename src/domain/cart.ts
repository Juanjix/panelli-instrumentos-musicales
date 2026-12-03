/**
 * Cart domain: pure, framework-free functions.
 *
 * Persisted cart lines only identify what was chosen (SKU + quantity).
 * Prices, names and stock always come from a `SkuIndex` built from the
 * catalogue repository, so stored values are never trusted.
 */
import type { ARS, ImageAsset, Product } from "./types.ts";

export const MAX_UNITS_PER_LINE = 99;

/** What the visitor chose. This is the only shape that is persisted. */
export interface CartLine {
  sku: string;
  productId: string;
  variantId?: string;
  quantity: number;
}

/** A sellable unit resolved from the catalogue (product or one of its variants). */
export interface PurchasableSku {
  sku: string;
  productId: string;
  variantId?: string;
  slug: string;
  brandName: string;
  model: string;
  variantLabel?: string;
  /** Selector label, e.g. "Acabado". */
  variantKind?: string;
  price: ARS;
  stock: number;
  image: ImageAsset | null;
}

export type SkuIndex = Readonly<Record<string, PurchasableSku>>;

export type CartError =
  | { code: "invalid-quantity" }
  | { code: "unknown-sku" }
  | { code: "out-of-stock" }
  | { code: "stock-limit"; available: number; inCart: number };

export type CartResult = { ok: true; lines: CartLine[] } | { ok: false; error: CartError };

export function isPositiveInt(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n > 0;
}

/** Products with variants sell only their variants; the base SKU is not purchasable. */
export function purchasablesFor(product: Product, brandName: string): PurchasableSku[] {
  const base = {
    productId: product.id,
    slug: product.slug,
    brandName,
    model: product.model,
  };
  if (product.variants?.length) {
    return product.variants.map((v) => ({
      ...base,
      sku: v.sku,
      variantId: v.id,
      variantLabel: v.label,
      variantKind: product.variantLabel ?? "Opción",
      price: v.price,
      stock: v.stock,
      image: v.images[0] ?? product.images[0] ?? null,
    }));
  }
  return [
    {
      ...base,
      sku: product.sku,
      price: product.price,
      stock: product.stock,
      image: product.images[0] ?? null,
    },
  ];
}

export function buildSkuIndex(products: readonly Product[], brandName: (slug: string) => string): SkuIndex {
  const index: Record<string, PurchasableSku> = {};
  for (const p of products) for (const item of purchasablesFor(p, brandName(p.brandSlug))) index[item.sku] = item;
  return index;
}

/** Looks up a line and checks the stored product/variant ids still match the SKU. */
export function lookup(index: SkuIndex, line: Pick<CartLine, "sku" | "productId" | "variantId">) {
  const item = index[line.sku];
  if (!item || item.productId !== line.productId || (item.variantId ?? undefined) !== (line.variantId ?? undefined)) {
    return null;
  }
  return item;
}

function maxFor(item: PurchasableSku) {
  return Math.min(item.stock, MAX_UNITS_PER_LINE);
}

/** Adds units of a SKU. Matching SKUs merge; the cumulative quantity is capped by stock. */
export function addLine(lines: readonly CartLine[], sku: string, quantity: number, index: SkuIndex): CartResult {
  if (!isPositiveInt(quantity)) return { ok: false, error: { code: "invalid-quantity" } };
  const item = index[sku];
  if (!item) return { ok: false, error: { code: "unknown-sku" } };
  if (item.stock <= 0) return { ok: false, error: { code: "out-of-stock" } };
  const existing = lines.find((l) => l.sku === sku);
  const inCart = existing?.quantity ?? 0;
  const available = maxFor(item);
  if (inCart + quantity > available) return { ok: false, error: { code: "stock-limit", available, inCart } };
  if (existing) {
    return {
      ok: true,
      lines: lines.map((l) => (l.sku === sku ? { ...l, quantity: inCart + quantity } : l)),
    };
  }
  const line: CartLine = { sku, productId: item.productId, quantity };
  if (item.variantId) line.variantId = item.variantId;
  return { ok: true, lines: [...lines, line] };
}

/** Sets an existing line's quantity (1..stock). Use removeLine to drop a line. */
export function setLineQuantity(
  lines: readonly CartLine[],
  sku: string,
  quantity: number,
  index: SkuIndex,
): CartResult {
  if (!isPositiveInt(quantity)) return { ok: false, error: { code: "invalid-quantity" } };
  const line = lines.find((l) => l.sku === sku);
  const item = line ? lookup(index, line) : null;
  if (!line || !item) return { ok: false, error: { code: "unknown-sku" } };
  if (item.stock <= 0) return { ok: false, error: { code: "out-of-stock" } };
  const available = maxFor(item);
  // Lowering an over-stock line is always allowed, raising past stock is not.
  if (quantity > available && quantity >= line.quantity) {
    return {
      ok: false,
      error: { code: "stock-limit", available, inCart: line.quantity },
    };
  }
  return {
    ok: true,
    lines: lines.map((l) => (l.sku === sku ? { ...l, quantity } : l)),
  };
}

export function incrementLine(lines: readonly CartLine[], sku: string, index: SkuIndex): CartResult {
  const line = lines.find((l) => l.sku === sku);
  return line ? setLineQuantity(lines, sku, line.quantity + 1, index) : { ok: false, error: { code: "unknown-sku" } };
}

/** Never goes below one unit; removal is an explicit action. */
export function decrementLine(lines: readonly CartLine[], sku: string, index: SkuIndex): CartResult {
  const line = lines.find((l) => l.sku === sku);
  if (!line) return { ok: false, error: { code: "unknown-sku" } };
  return setLineQuantity(lines, sku, Math.max(1, line.quantity - 1), index);
}

export function removeLine(lines: readonly CartLine[], sku: string): CartLine[] {
  return lines.filter((l) => l.sku !== sku);
}

export function totalUnits(lines: readonly CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export type LineStatus = "ok" | "unavailable" | "out-of-stock" | "exceeds-stock";

export interface ResolvedLine {
  line: CartLine;
  item: PurchasableSku | null;
  status: LineStatus;
  /** Current catalogue price; 0 when the SKU is unavailable. */
  unitPrice: ARS;
  subtotal: ARS;
}

export interface ResolvedCart {
  lines: ResolvedLine[];
  /** Units and subtotal of purchasable lines only. */
  units: number;
  subtotal: ARS;
  issues: number;
  /** True when there is something to buy and nothing needs fixing. */
  ready: boolean;
}

export function lineSubtotal(unitPrice: ARS, quantity: number): ARS {
  return Math.round(unitPrice) * quantity;
}

/** Re-prices and re-validates the cart against the current catalogue. */
export function resolveCart(lines: readonly CartLine[], index: SkuIndex): ResolvedCart {
  const resolved = lines.map((line): ResolvedLine => {
    const item = lookup(index, line);
    if (!item)
      return {
        line,
        item: null,
        status: "unavailable",
        unitPrice: 0,
        subtotal: 0,
      };
    const status: LineStatus = item.stock <= 0 ? "out-of-stock" : line.quantity > maxFor(item) ? "exceeds-stock" : "ok";
    return {
      line,
      item,
      status,
      unitPrice: item.price,
      subtotal: lineSubtotal(item.price, line.quantity),
    };
  });
  const ok = resolved.filter((r) => r.status === "ok");
  const issues = resolved.length - ok.length;
  return {
    lines: resolved,
    units: totalUnits(ok.map((r) => r.line)),
    subtotal: ok.reduce((sum, r) => sum + r.subtotal, 0),
    issues,
    ready: ok.length > 0 && issues === 0,
  };
}

/**
 * Turns anything read from storage into valid lines: drops malformed
 * entries, merges duplicate SKUs and caps quantities. Never throws.
 */
export function sanitizeLines(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];
  const bySku = new Map<string, CartLine>();
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const { sku, productId, variantId, quantity } = raw as Record<string, unknown>;
    if (typeof sku !== "string" || !sku || typeof productId !== "string" || !productId) continue;
    if (variantId !== undefined && typeof variantId !== "string") continue;
    if (!isPositiveInt(quantity)) continue;
    const prev = bySku.get(sku);
    if (prev) {
      prev.quantity = Math.min(prev.quantity + quantity, MAX_UNITS_PER_LINE);
      continue;
    }
    const line: CartLine = {
      sku,
      productId,
      quantity: Math.min(quantity, MAX_UNITS_PER_LINE),
    };
    if (typeof variantId === "string") line.variantId = variantId;
    bySku.set(sku, line);
  }
  return [...bySku.values()];
}

/** Customer-facing message for a failed cart operation. */
export function cartErrorMessage(error: CartError): string {
  switch (error.code) {
    case "invalid-quantity":
      return "La cantidad tiene que ser un número entero mayor a cero.";
    case "unknown-sku":
      return "Este producto ya no está disponible en el catálogo de la demo.";
    case "out-of-stock":
      return "Este producto está sin stock.";
    case "stock-limit": {
      const left = Math.max(0, error.available - error.inCart);
      if (left === 0) {
        return error.available === 1
          ? "Ya tenés en el carrito la única unidad disponible."
          : `Ya tenés en el carrito las ${error.available} unidades disponibles.`;
      }
      return `Solo podés sumar ${left} ${left === 1 ? "unidad más" : "unidades más"}: hay ${error.available} en stock.`;
    }
  }
}
