import { expect, test } from "@playwright/test";
import { products } from "../../src/data/mock/products";
import { brands } from "../../src/data/mock/taxonomy";
import {
  addLine,
  buildSkuIndex,
  decrementLine,
  incrementLine,
  lineSubtotal,
  removeLine,
  resolveCart,
  sanitizeLines,
  setLineQuantity,
  totalUnits,
  type CartLine,
} from "../../src/domain/cart";
import { buildDemoOrder, isDemoOrder, newOrderId, quoteCart } from "../../src/domain/order";
import { createLocalOrderRepository, ORDERS_STORAGE_KEY } from "../../src/repositories/orders";

const index = buildSkuIndex(products, (s) => brands.find((b) => b.slug === s)?.name ?? "");
const STRAT_SUNBURST = "PNL-0001-01"; // stock 2
const STRAT_WHITE = "PNL-0001-02"; // stock 1
const STRAT_BLACK = "PNL-0001-03"; // stock 0
const simple = Object.values(index).find((i) => !i.variantId && i.stock >= 5)!;
const soldOut = Object.values(index).find((i) => !i.variantId && i.stock === 0)!;

function add(lines: CartLine[], sku: string, qty: number) {
  const r = addLine(lines, sku, qty, index);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.lines;
}

test.describe("cart domain", () => {
  test("index exposes variant SKUs only for products with variants", () => {
    expect(index["PNL-0001"]).toBeUndefined();
    expect(index[STRAT_SUNBURST]?.variantLabel).toBe("3-Color Sunburst");
    expect(simple.stock).toBeGreaterThanOrEqual(5);
  });

  test("matching SKUs merge, different variants stay separate", () => {
    let lines = add([], STRAT_SUNBURST, 1);
    lines = add(lines, STRAT_SUNBURST, 1);
    lines = add(lines, STRAT_WHITE, 1);
    expect(lines).toHaveLength(2);
    expect(lines.find((l) => l.sku === STRAT_SUNBURST)).toMatchObject({
      quantity: 2,
      variantId: "pnl-0001-v1",
    });
    expect(lines.find((l) => l.sku === STRAT_WHITE)).toMatchObject({
      quantity: 1,
      variantId: "pnl-0001-v2",
    });
    expect(totalUnits(lines)).toBe(3);
  });

  test("cumulative quantity cannot exceed stock", () => {
    const lines = add([], STRAT_SUNBURST, 2);
    const r = addLine(lines, STRAT_SUNBURST, 1, index);
    expect(r).toEqual({
      ok: false,
      error: { code: "stock-limit", available: 2, inCart: 2 },
    });
    expect(addLine([], STRAT_SUNBURST, 3, index).ok).toBe(false);
    expect(incrementLine(lines, STRAT_SUNBURST, index).ok).toBe(false);
  });

  test("out-of-stock, unknown SKUs and invalid quantities are rejected", () => {
    expect(addLine([], STRAT_BLACK, 1, index)).toEqual({
      ok: false,
      error: { code: "out-of-stock" },
    });
    expect(addLine([], soldOut.sku, 1, index)).toEqual({
      ok: false,
      error: { code: "out-of-stock" },
    });
    expect(addLine([], "NO-EXISTE", 1, index)).toEqual({
      ok: false,
      error: { code: "unknown-sku" },
    });
    for (const q of [0, -1, 1.5, Number.NaN]) {
      expect(addLine([], simple.sku, q, index)).toEqual({
        ok: false,
        error: { code: "invalid-quantity" },
      });
    }
  });

  test("increment, decrement, set, remove and totals", () => {
    let lines = add([], simple.sku, 1);
    lines = (incrementLine(lines, simple.sku, index) as { lines: CartLine[] }).lines;
    lines = (incrementLine(lines, simple.sku, index) as { lines: CartLine[] }).lines;
    expect(lines[0]!.quantity).toBe(3);
    lines = (decrementLine(lines, simple.sku, index) as { lines: CartLine[] }).lines;
    expect(lines[0]!.quantity).toBe(2);
    // Never below one.
    lines = (setLineQuantity(lines, simple.sku, 1, index) as { lines: CartLine[] }).lines;
    lines = (decrementLine(lines, simple.sku, index) as { lines: CartLine[] }).lines;
    expect(lines[0]!.quantity).toBe(1);
    lines = add(lines, STRAT_SUNBURST, 2);
    const cart = resolveCart(lines, index);
    expect(cart.units).toBe(3);
    expect(cart.subtotal).toBe(simple.price + 2 * index[STRAT_SUNBURST]!.price);
    expect(cart.lines[1]!.subtotal).toBe(lineSubtotal(index[STRAT_SUNBURST]!.price, 2));
    expect(Number.isInteger(cart.subtotal)).toBe(true);
    expect(removeLine(lines, simple.sku)).toHaveLength(1);
  });

  test("resolveCart uses catalogue prices and flags stale lines", () => {
    const stale: CartLine[] = [
      {
        sku: STRAT_SUNBURST,
        productId: "pnl-0001",
        variantId: "pnl-0001-v1",
        quantity: 5,
      },
      {
        sku: STRAT_BLACK,
        productId: "pnl-0001",
        variantId: "pnl-0001-v3",
        quantity: 1,
      },
      { sku: "GONE-1", productId: "pnl-9999", quantity: 1 },
      { sku: simple.sku, productId: "otro-id", quantity: 1 },
    ];
    const cart = resolveCart(stale, index);
    expect(cart.lines.map((l) => l.status)).toEqual(["exceeds-stock", "out-of-stock", "unavailable", "unavailable"]);
    expect(cart.ready).toBe(false);
    expect(cart.subtotal).toBe(0);
    // Lowering an over-stock line is allowed.
    expect(setLineQuantity(stale, STRAT_SUNBURST, 2, index).ok).toBe(true);
  });

  test("sanitizeLines never throws and drops malformed data", () => {
    for (const junk of [null, undefined, 42, "x", {}, [null, 1, "a", { sku: 3 }]]) {
      expect(sanitizeLines(junk)).toEqual([]);
    }
    const lines = sanitizeLines([
      { sku: "A", productId: "p", quantity: 2 },
      { sku: "A", productId: "p", quantity: 3 },
      { sku: "B", productId: "p", quantity: 0 },
      { sku: "C", productId: "p", quantity: 1.2 },
      { sku: "D", productId: "p", variantId: 7, quantity: 1 },
      { sku: "E", productId: "p", quantity: 500 },
    ]);
    expect(lines).toEqual([
      { sku: "A", productId: "p", quantity: 5 },
      { sku: "E", productId: "p", quantity: 99 },
    ]);
  });
});

test.describe("demo orders", () => {
  function memoryStorage() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      m,
    };
  }

  test("quote revalidates, totals include illustrative shipping", () => {
    expect(quoteCart([], index, "retiro")).toEqual({
      ok: false,
      reason: "empty",
    });
    const lines = add(add([], STRAT_SUNBURST, 1), simple.sku, 2);
    const q = quoteCart(lines, index, "envio");
    if (!q.ok) throw new Error("quote failed");
    expect(q.quote.subtotal).toBe(index[STRAT_SUNBURST]!.price + 2 * simple.price);
    expect(q.quote.total).toBe(q.quote.subtotal + q.quote.shippingCost);
    expect(q.quote.shippingCost).toBeGreaterThan(0);
    const pickup = quoteCart(lines, index, "retiro");
    expect(pickup.ok && pickup.quote.shippingCost).toBe(0);
    const stale = [{ ...lines[0]!, quantity: 9 }];
    expect(quoteCart(stale, index, "retiro")).toEqual({
      ok: false,
      reason: "issues",
    });
  });

  test("repository is idempotent per checkout and survives bad storage", () => {
    const storage = memoryStorage();
    const repo = createLocalOrderRepository(storage);
    const q = quoteCart(add([], STRAT_WHITE, 1), index, "retiro");
    if (!q.ok) throw new Error("quote failed");
    const now = new Date("2026-12-03T12:00:00Z");
    const order = buildDemoOrder(q.quote, "transferencia", {
      id: newOrderId(now),
      checkoutKey: "k1",
      createdAt: now.toISOString(),
    });
    expect(order).toMatchObject({
      status: "demo",
      payment: { status: "simulado-sin-cobro" },
      customer: { fictional: true },
    });
    expect(order.lines[0]).toMatchObject({
      sku: STRAT_WHITE,
      variantLabel: "Polar White",
      quantity: 1,
    });
    expect(isDemoOrder(order)).toBe(true);
    expect(order.id).toMatch(/^DEMO-261203-[A-Z0-9]{6}$/);

    expect(repo.create(order).created).toBe(true);
    const again = repo.create({ ...order, id: "DEMO-OTRO" });
    expect(again).toEqual({ order, created: false });
    expect(repo.list()).toHaveLength(1);
    expect(repo.get(order.id)?.total).toBe(order.total);
    expect(repo.get("DEMO-NO-EXISTE")).toBeNull();

    storage.setItem(ORDERS_STORAGE_KEY, "{not json");
    expect(repo.list()).toEqual([]);
    storage.setItem(ORDERS_STORAGE_KEY, JSON.stringify({ version: 1, orders: [{ id: "x" }, order] }));
    expect(repo.list()).toHaveLength(1);
  });
});
