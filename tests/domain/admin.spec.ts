import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { readSheet } from "read-excel-file/node";
import { products as seed } from "../../src/data/mock/products";
import { brands, categories } from "../../src/data/mock/taxonomy";
import {
  applySkuChanges,
  mergeCatalog,
  normalizeProduct,
  sanitizeOverlay,
  upsertOverlay,
  validateProduct,
  type Taxonomy,
} from "../../src/domain/catalog";
import { analyzeImport, changedSkus, type Cell } from "../../src/domain/import";
import { buildDemoOrder, isDemoOrder, newOrderId, quoteCart } from "../../src/domain/order";
import { buildSkuIndex } from "../../src/domain/cart";
import { parseCsvText } from "../../src/lib/spreadsheet";
import type { Product } from "../../src/domain/types";

const taxonomy: Taxonomy = { categories, brands };
const FIX = "public/demo/importacion";
const TODAY = "2026-12-03";
const csv = (file: string) => {
  const r = parseCsvText(readFileSync(`${FIX}/${file}`, "utf8"));
  if (!r.ok) throw new Error(r.error);
  return r.table;
};
const byId = (all: readonly Product[], id: string) => all.find((p) => p.id === id)!;

test.describe("effective catalogue", () => {
  test("overlay replaces seed records by id and adds new ones", () => {
    const edited = { ...byId(seed, "pnl-0003"), price: 999000 };
    const plan = analyzeImport(csv("ejemplo-valido.csv"), seed, taxonomy, TODAY);
    const created = plan.changed.find((p) => p.sku === "DEMO-GT-101")!;
    const all = mergeCatalog(seed, [edited, created]);
    expect(all).toHaveLength(seed.length + 1);
    expect(byId(all, "pnl-0003").price).toBe(999000);
    expect(byId(seed, "pnl-0003").price).toBe(1290000); // seed is never mutated
  });

  test("corrupt or colliding overlay records are dropped, never thrown", () => {
    const good = { ...byId(seed, "pnl-0005"), stock: 1 };
    const collidingSku = { ...byId(seed, "pnl-0006"), id: "loc-x", slug: "otro-slug" };
    const badPrice = { ...byId(seed, "pnl-0007"), price: -5 };
    const badBrand = { ...byId(seed, "pnl-0008"), brandSlug: "no-existe" };
    const r = sanitizeOverlay([good, collidingSku, badPrice, badBrand, null, "x", { id: 1 }], seed, taxonomy);
    expect(r.products.map((p) => p.id)).toEqual(["pnl-0005"]);
    expect(r.dropped).toBe(6);
    expect(sanitizeOverlay("not an array", seed, taxonomy)).toEqual({ products: [], dropped: 0 });
  });

  test("validateProduct enforces taxonomy, integers, non-negative stock and SKU uniqueness", () => {
    const base = byId(seed, "pnl-0003");
    const others = seed.filter((p) => p.id !== base.id);
    expect(validateProduct(base, others, taxonomy)).toEqual({});
    const e = validateProduct(
      { ...base, sku: "PNL-0005", price: 10.5, stock: -1, subcategory: "delay", slug: byId(seed, "pnl-0004").slug },
      others,
      taxonomy,
    );
    expect(Object.keys(e).sort()).toEqual(["price", "sku", "slug", "stock", "subcategory"]);
  });

  test("variant SKU changes keep parent price = min and stock = sum", () => {
    const [changed] = applySkuChanges(seed, [{ sku: "PNL-0001-01", price: 2000000, stock: 7 }]);
    expect(changed!.id).toBe("pnl-0001");
    expect(changed!.price).toBe(Math.min(...changed!.variants!.map((v) => v.price)));
    expect(changed!.stock).toBe(changed!.variants!.reduce((n, v) => n + v.stock, 0));
    expect(applySkuChanges(seed, [{ sku: "PNL-0003", price: 1290000 }])).toEqual([]); // no-op
  });
});

test.describe("spreadsheet import", () => {
  test("valid CSV is classified and the plan is applicable", () => {
    const plan = analyzeImport(csv("ejemplo-valido.csv"), seed, taxonomy, TODAY);
    expect(plan.fileErrors).toEqual([]);
    expect(plan.summary).toMatchObject({ total: 8, new: 4, updated: 3, unchanged: 1, invalid: 0 });
    expect(plan.canApply).toBe(true);
    const upd = plan.rows.find((r) => r.sku === "PNL-0003")!;
    expect(upd.before).toEqual({ price: 1290000, stock: 5 });
    expect(upd.after).toEqual({ price: 1249000, stock: 6 });
    const created = plan.changed.find((p) => p.sku === "DEMO-AC-401")!;
    expect(created.publication).toBe("draft");
    expect(created.images[0]!.kind).not.toBe("photo");
    expect(created.id).toBe("loc-demo-ac-401");
  });

  test("XLSX fixture yields the same plan as the CSV", async () => {
    const table = (await readSheet(readFileSync(`${FIX}/ejemplo-valido.xlsx`), { parseNumber: (s: string) => s })) as Cell[][];
    const a = analyzeImport(table, seed, taxonomy, TODAY);
    const b = analyzeImport(csv("ejemplo-valido.csv"), seed, taxonomy, TODAY);
    expect(a.summary).toEqual(b.summary);
    expect(changedSkus(a).sort()).toEqual(changedSkus(b).sort());
  });

  test("invalid and duplicate rows block the whole import", () => {
    const plan = analyzeImport(csv("ejemplo-invalido.csv"), seed, taxonomy, TODAY);
    expect(plan.canApply).toBe(false);
    expect(plan.changed).toEqual([]);
    const errs = (sku: string) => plan.rows.filter((r) => r.sku === sku).flatMap((r) => r.errors).join(" ");
    expect(plan.rows.filter((r) => r.sku === "DEMO-X-1").every((r) => r.kind === "invalid")).toBe(true);
    expect(errs("DEMO-X-1")).toContain("repetido");
    expect(errs("DEMO-X-2")).toContain("Precio inválido «12.500,50»");
    expect(errs("DEMO-X-3")).toContain("Precio inválido «abc»");
    expect(errs("PNL-0008")).toContain("Stock inválido «-2»");
    expect(errs("DEMO-X-4")).toContain("Marca desconocida");
    expect(errs("DEMO-X-5")).toContain("faltan: precio");
    expect(errs("DEMO-X-6")).toContain("no es una subcategoría");
    expect(plan.rows.find((r) => r.sku === "PNL-0010")!.kind).toBe("updated");
  });

  test("identity changes on existing SKUs are rejected", () => {
    const table: Cell[][] = [
      ["sku", "marca", "precio", "nombre"],
      ["PNL-0003", "Marca Demo", "100", ""],
      ["PNL-0001-02", "", "100", "Otro nombre"],
      ["PNL-0001", "", "100", ""],
    ];
    const plan = analyzeImport(table, seed, taxonomy, TODAY);
    expect(plan.rows.map((r) => r.kind)).toEqual(["invalid", "invalid", "invalid"]);
  });

  test("analysis never mutates its inputs and re-import is idempotent", () => {
    const table = csv("ejemplo-valido.csv");
    const before = JSON.stringify(seed);
    const first = analyzeImport(table, seed, taxonomy, TODAY);
    expect(JSON.stringify(seed)).toBe(before);
    const effective = mergeCatalog(seed, upsertOverlay([], first.changed));
    const second = analyzeImport(table, effective, taxonomy, TODAY);
    expect(second.summary).toMatchObject({ new: 0, updated: 0, unchanged: 8, invalid: 0 });
    expect(second.canApply).toBe(false);
  });

  test("file-level problems: unknown columns, missing sku, row limit, ambiguous delimiter text", () => {
    expect(analyzeImport([["nombre", "precio"]], seed, taxonomy, TODAY).fileErrors[0]).toContain("sku");
    expect(analyzeImport([["sku", "color"]], seed, taxonomy, TODAY).fileErrors.join(" ")).toContain("«color»");
    const big: Cell[][] = [["sku", "stock"], ...Array.from({ length: 5001 }, (_, i) => [`X-${i}`, "1"])];
    expect(analyzeImport(big, seed, taxonomy, TODAY).fileErrors[0]).toContain("máximo es 5000");
    const semi = parseCsvText("sku;precio\nPNL-0003;1200000\n");
    expect(semi.ok && semi.table[1]).toEqual(["PNL-0003", "1200000"]);
  });

  test("3,000-row fixture is analysed within budget", () => {
    const table = csv("catalogo-3000.csv");
    const t0 = performance.now();
    const plan = analyzeImport(table, seed, taxonomy, TODAY);
    const ms = performance.now() - t0;
    expect(plan.summary).toMatchObject({ total: 3000, new: 3000, invalid: 0 });
    const bytes = JSON.stringify({ version: 1, products: plan.changed }).length;
    console.log(`[import] 3000 rows analysed in ${ms.toFixed(0)} ms; overlay ≈ ${(bytes / 1024).toFixed(0)} KB`);
    expect(ms).toBeLessThan(2000);
    expect(sanitizeOverlay(plan.changed, seed, taxonomy).dropped).toBe(0);
  });
});

test.describe("order snapshots", () => {
  const index = buildSkuIndex(seed, (s) => brands.find((b) => b.slug === s)?.name ?? "");
  const q = quoteCart([{ sku: "PNL-0003", productId: "pnl-0003", quantity: 1 }], index, "retiro");
  if (!q.ok) throw new Error("quote");
  const now = new Date("2026-12-03T12:00:00Z");
  const order = buildDemoOrder(q.quote, "transferencia", {
    id: newOrderId(now),
    checkoutKey: "k-admin",
    createdAt: now.toISOString(),
  });

  test("isDemoOrder accepts a real snapshot and rejects tampered ones", () => {
    expect(isDemoOrder(order)).toBe(true);
    const clone = () => JSON.parse(JSON.stringify(order));
    const bad: ((o: ReturnType<typeof clone>) => void)[] = [
      (o) => (o.id = "x"),
      (o) => (o.createdAt = "ayer"),
      (o) => (o.lines[0].quantity = 0),
      (o) => (o.lines[0].unitPrice = 1.5),
      (o) => (o.total = o.total + 1),
      (o) => (o.lines = []),
      (o) => (o.payment.status = "pagado"),
      (o) => (o.delivery.method = "drone"),
      (o) => (o.lines[0].subtotal = 1),
      (o) => (o.customer.fictional = false),
    ];
    for (const mutate of bad) {
      const o = clone();
      mutate(o);
      expect(isDemoOrder(o)).toBe(false);
    }
  });

  test("snapshot keeps the historical price after a catalogue change", () => {
    const [changed] = applySkuChanges(seed, [{ sku: "PNL-0003", price: 1500000 }]);
    expect(normalizeProduct(changed!).price).toBe(1500000);
    expect(order.lines[0]!.unitPrice).toBe(1290000);
  });
});
