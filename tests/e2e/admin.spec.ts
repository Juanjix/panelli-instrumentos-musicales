import { expect, test, type Page } from "@playwright/test";

/** RFC-004: demo admin, browser-local catalogue overlay, storefront sync and spreadsheet import. */

const FIX = "public/demo/importacion";

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const overlay = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("panelli:catalog");
    return raw ? (JSON.parse(raw) as { products: { id: string; sku: string; price: number; stock: number }[] }).products : [];
  });

async function importFile(page: Page, file: string) {
  await page.goto("/admin/importar");
  await page.getByTestId("import-file").setInputFiles(`${FIX}/${file}`);
  await expect(page.getByTestId("import-preview")).toBeVisible();
}

async function confirmImport(page: Page) {
  await page.getByTestId("import-confirm").click();
  await expect(page.getByTestId("import-done")).toBeVisible();
}

async function createProduct(page: Page, sku: string, model: string, price: string, stock: string) {
  await page.goto("/admin/productos/nuevo");
  await page.locator("#f-name").fill(`Marca Demo ${model}`);
  await page.locator("#f-model").fill(model);
  await page.locator("#f-brand").selectOption("marca-demo");
  await page.locator("#f-cat").selectOption("pedales");
  await page.locator("#f-sub").selectOption("delay");
  await page.locator("#f-summary").fill("Producto ficticio de prueba.");
  await page.locator("#f-sku").fill(sku);
  await page.locator("#f-price").fill(price);
  await page.locator("#f-stock").fill(stock);
  await page.getByRole("button", { name: "Crear producto" }).first().click();
  await expect(page).toHaveURL(/\/admin\/productos\/loc-.*guardado=1/);
}

test("admin is labelled as a public demo and links back to the store", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/admin");
  await expect(page.getByTestId("admin-demo-notice")).toContainText("no es un panel seguro");
  await expect(page.getByRole("link", { name: "Ver tienda" })).toHaveAttribute("href", "/");
  await expect(page.locator('[data-metric="Productos publicados"]')).toBeVisible();
  await expect(page.getByText("Todavía no hay pedidos en este navegador.")).toBeVisible();
  // Storefront chrome is not rendered inside the admin.
  await expect(page.getByTestId("cart-link")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("created product appears in the storefront, search and detail, and survives refresh", async ({ page }) => {
  const errors = trackErrors(page);
  await createProduct(page, "DEMO-E2E-1", "Eco Prueba", "123000", "3");
  await expect(page.getByTestId("editor-message")).toContainText("Cambios guardados");

  await page.goto("/productos?q=eco+prueba");
  const card = page.getByRole("link", { name: "Eco Prueba", exact: true });
  await expect(card).toBeVisible();
  await card.click();
  await expect(page.getByTestId("local-product")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Eco Prueba");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Eco Prueba");
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByTestId("cart-link")).toHaveAttribute("data-count", "1");
  expect(errors).toEqual([]);
});

test("unknown product slug still shows not found", async ({ page }) => {
  await page.goto("/productos/no-existe-este-producto");
  await expect(page.getByRole("heading", { name: "No encontramos esta página." })).toBeVisible();
});

test("inventory edit updates price and stock in the storefront and the cart revalidates", async ({ page }) => {
  await page.goto("/admin/inventario");
  const row = page.locator('[data-testid="inventory-table"] [data-sku="PNL-0003"]');
  await row.getByLabel("Precio de PNL-0003").fill("1111000");
  await row.getByLabel("Stock de PNL-0003").fill("1");
  await page.getByRole("button", { name: /Guardar cambios \(1\)/ }).click();
  await expect(page.getByTestId("inventory-message")).toContainText("Guardamos");

  const stored = (await overlay(page)).find((p) => p.sku === "PNL-0003")!;
  expect(stored).toMatchObject({ price: 1111000, stock: 1 });

  // Refresh: the storefront reads the overlay again.
  await page.goto("/productos");
  await page.reload();
  const slug = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem("panelli:catalog")!).products.find((x: { sku: string }) => x.sku === "PNL-0003");
    return p.slug as string;
  });
  await page.goto(`/productos/${slug}`);
  await expect(page.getByTestId("product-price")).toHaveText(/1\.111\.000/);
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-subtotal")).toHaveText(/1\.111\.000/);

  // Stock drops to zero in the admin: the cart line becomes unavailable and checkout is blocked.
  await page.goto("/admin/inventario");
  await page.locator('[data-sku="PNL-0003"]').getByLabel("Stock de PNL-0003").fill("0");
  await page.getByRole("button", { name: /Guardar cambios \(1\)/ }).click();
  await expect(page.getByTestId("inventory-message")).toContainText("Guardamos");
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-issues")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir al checkout" })).toHaveCount(0);
});

test("archived products cannot be bought and leave listings", async ({ page }) => {
  await page.goto("/productos/fender-player-ii-stratocaster");
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByTestId("cart-link")).toHaveAttribute("data-count", "1");

  await page.goto("/admin/productos");
  await page.getByPlaceholder("Buscar por nombre, modelo o SKU").fill("PNL-0001");
  const archive = page.getByRole("button", { name: "Archivar Fender Player II Stratocaster" }).first();
  await archive.click();
  await expect(page.getByRole("button", { name: "Restaurar Fender Player II Stratocaster" }).first()).toBeVisible();

  await page.goto("/productos/fender-player-ii-stratocaster");
  await expect(page.getByTestId("product-unavailable")).toBeVisible();
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toHaveCount(0);
  await page.goto("/productos?q=stratocaster");
  await expect(page.getByRole("link", { name: /Player II Stratocaster/ })).toHaveCount(0);
  await page.goto("/checkout");
  await expect(page.getByTestId("checkout-issues")).toBeVisible();
});

test("storefront order shows in the admin with its historical price", async ({ page }) => {
  await page.goto("/productos/fender-player-ii-stratocaster");
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await page.goto("/checkout");
  await page.getByRole("button", { name: "Confirmar pedido de demostración" }).click();
  await expect(page).toHaveURL(/pedido=DEMO-/);
  const id = (await page.getByTestId("order-id").textContent())!.trim();

  // Change the price after the purchase.
  await page.goto("/admin/inventario");
  await page.getByLabel("Precio de PNL-0001-01").fill("2999000");
  await page.getByRole("button", { name: /Guardar cambios \(1\)/ }).click();
  await expect(page.getByTestId("inventory-message")).toContainText("Guardamos");

  await page.goto("/admin/pedidos");
  await page.getByPlaceholder("Buscar por número, producto o SKU").fill(id);
  await page.getByRole("link", { name: id }).click();
  await expect(page.getByTestId("admin-order")).toBeVisible();
  await expect(page.getByTestId("order-unit-price").first()).toHaveText(/2\.390\.000/);
  await page.goto("/admin");
  await expect(page.getByText(id)).toBeVisible();
});

test("corrupt local storage is ignored without crashing", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("panelli:catalog", "{not json");
    localStorage.setItem("panelli:demo-orders", JSON.stringify({ version: 1, orders: [{ id: "DEMO-1", total: -1 }] }));
  });
  await page.goto("/admin");
  await expect(page.locator('[data-metric="Pedidos de demostración"]')).toContainText("0");
  await page.goto("/productos");
  await expect(page.getByRole("link", { name: /Player II Stratocaster/ }).first()).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem("panelli:catalog", JSON.stringify({ version: 1, products: [{ id: "pnl-0003", price: "gratis" }] })),
  );
  await page.goto("/admin");
  await expect(page.getByTestId("dropped-notice")).toBeVisible();
  expect(errors).toEqual([]);
});

test("CSV import: preview does not mutate, confirm applies atomically, re-import is idempotent", async ({ page }) => {
  await importFile(page, "ejemplo-valido.csv");
  const preview = page.getByTestId("import-preview");
  await expect(preview.locator('[data-summary="new"]')).toContainText("4");
  await expect(preview.locator('[data-summary="updated"]')).toContainText("3");
  await expect(preview.locator('[data-summary="unchanged"]')).toContainText("1");
  expect(await overlay(page)).toEqual([]);

  await confirmImport(page);
  const after = await overlay(page);
  expect(after.map((p) => p.id).sort()).toEqual(
    ["loc-demo-ac-401", "loc-demo-bj-201", "loc-demo-gt-101", "loc-demo-pd-301", "pnl-0001", "pnl-0003", "pnl-0005"].sort(),
  );

  await importFile(page, "ejemplo-valido.csv");
  await expect(page.getByTestId("import-preview").locator('[data-summary="unchanged"]')).toContainText("8");
  await expect(page.getByTestId("import-confirm")).toBeDisabled();

  // Updated storefront: the imported draft is hidden; the published one is listed.
  await page.goto("/productos?q=marca+demo");
  await expect(page.getByRole("link", { name: /Estudio 101/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Cuerdas 010/ })).toHaveCount(0);
});

test("XLSX import applies the same changes", async ({ page }) => {
  await importFile(page, "ejemplo-valido.xlsx");
  await expect(page.getByTestId("import-preview")).toContainText("XLSX");
  await expect(page.getByTestId("import-preview").locator('[data-summary="new"]')).toContainText("4");
  await confirmImport(page);
  expect((await overlay(page)).find((p) => p.sku === "PNL-0003")).toMatchObject({ price: 1249000, stock: 6 });
});

test("invalid and duplicate rows block the import", async ({ page }) => {
  await importFile(page, "ejemplo-invalido.csv");
  await expect(page.getByTestId("import-blocked")).toBeVisible();
  await expect(page.getByTestId("import-confirm")).toBeDisabled();
  await expect(page.getByTestId("import-preview")).toContainText("SKU repetido");
  await expect(page.getByTestId("import-preview")).toContainText("12.500,50");
  expect(await overlay(page)).toEqual([]);
});

test("reset restores the seed and removes only demo keys", async ({ page }) => {
  await importFile(page, "ejemplo-valido.csv");
  await confirmImport(page);
  await page.evaluate(() => localStorage.setItem("otra-app:dato", "x"));
  await page.getByRole("button", { name: "Restablecer datos de demostración" }).click();
  await page.getByRole("button", { name: "Sí, restablecer" }).click();
  await expect(page.getByTestId("reset-done")).toBeVisible();
  expect(await overlay(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("otra-app:dato"))).toBe("x");
  await page.goto("/productos?q=marca+demo");
  await expect(page.getByRole("link", { name: /Estudio 101/ })).toHaveCount(0);
});

test("changes sync to another tab of the same browser", async ({ page, context }) => {
  const store = await context.newPage();
  await store.goto("/productos?q=eco+sincronizado");
  await expect(store.getByRole("link", { name: "Eco Sincronizado", exact: true })).toHaveCount(0);
  await createProduct(page, "DEMO-SYNC-1", "Eco Sincronizado", "99000", "2");
  await expect(store.getByRole("link", { name: "Eco Sincronizado", exact: true }).first()).toBeVisible();
});

test("3,000-row import: timings and storage", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "measured once");
  test.setTimeout(120_000);
  await page.goto("/admin/importar");
  const t0 = Date.now();
  await page.getByTestId("import-file").setInputFiles(`${FIX}/catalogo-3000.csv`);
  await expect(page.getByTestId("import-preview").locator('[data-summary="new"]')).toContainText("3000");
  const previewMs = Date.now() - t0;
  const t1 = Date.now();
  await confirmImport(page);
  const confirmMs = Date.now() - t1;
  const chars = await page.evaluate(() => localStorage.getItem("panelli:catalog")!.length);
  const t2 = Date.now();
  await page.goto("/productos?q=serie+l");
  await expect(page.getByText(/Página 1 de/)).toBeVisible();
  const storefrontMs = Date.now() - t2;
  info.annotations.push({
    type: "import-3000",
    description: `preview ${previewMs} ms, confirm ${confirmMs} ms, storefront ${storefrontMs} ms, overlay ${(chars / 1024).toFixed(0)} K chars`,
  });
  console.log(`[import-3000] ${info.annotations.at(-1)!.description}`);
  expect(previewMs).toBeLessThan(15_000);

  // XLSX version of the same file.
  await page.goto("/admin/importar");
  const t3 = Date.now();
  await page.getByTestId("import-file").setInputFiles(`${FIX}/catalogo-3000.xlsx`);
  await expect(page.getByTestId("import-preview").locator('[data-summary="unchanged"]')).toContainText("3000");
  console.log(`[import-3000-xlsx] preview ${Date.now() - t3} ms`);
});

test.describe("import safety (RFC-005 audit)", () => {
  test("a stale preview is not applied after the catalogue changed", async ({ page, context }) => {
    await importFile(page, "ejemplo-valido.csv");
    // Another tab changes the catalogue while the preview is open.
    const other = await context.newPage();
    await other.goto("/admin/inventario");
    await other.getByLabel("Stock de PNL-0003").fill("9");
    await other.getByRole("button", { name: /Guardar cambios \(1\)/ }).click();
    await expect(other.getByTestId("inventory-message")).toContainText("Guardamos");
    await page.getByTestId("import-confirm").click();
    await expect(page.getByTestId("import-save-error")).toContainText("El catálogo cambió");
    expect((await overlay(page)).map((p) => p.sku)).toEqual(["PNL-0003"]);
  });

  test("a storage write failure leaves the catalogue unchanged and can be retried", async ({ page }) => {
    await importFile(page, "ejemplo-valido.csv");
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {
        throw new DOMException("quota", "QuotaExceededError");
      };
      (window as unknown as { restoreSetItem: () => void }).restoreSetItem = () => {
        Storage.prototype.setItem = original;
      };
    });
    await page.getByTestId("import-confirm").click();
    await expect(page.getByTestId("import-save-error")).toContainText("No se pudo guardar");
    expect(await overlay(page)).toEqual([]);
    await page.evaluate(() => (window as unknown as { restoreSetItem: () => void }).restoreSetItem());
    await confirmImport(page);
    expect((await overlay(page)).length).toBe(7);
  });

  test("large imports paginate in the storefront", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one run is enough");
    await importFile(page, "catalogo-3000.csv");
    await confirmImport(page);
    await page.goto("/productos?q=serie+l");
    await expect(page.getByText("Página 1 de 63")).toBeVisible();
    await page.getByRole("link", { name: "Siguiente" }).click();
    await expect(page).toHaveURL(/pagina=2/);
    await expect(page.getByText("Página 2 de 63")).toBeVisible();
  });
});

test("variant management and restore reach the storefront", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/admin/productos/pnl-0001");
  await expect(page.getByTestId("variant-row")).toHaveCount(3);
  await page.getByRole("button", { name: "Agregar variante" }).click();
  await page.locator("#v-3-label").fill("Edición Demo");
  await page.locator("#v-3-sku").fill("DEMO-VAR-4");
  await page.locator("#v-3-price").fill("2100000");
  await page.locator("#v-3-stock").fill("2");
  await page.getByRole("button", { name: "Quitar variante 3" }).click(); // Black, sold out
  await expect(page.getByTestId("variant-row")).toHaveCount(3);
  await page.getByRole("button", { name: "Guardar cambios" }).first().click();
  await expect(page.getByTestId("editor-message")).toContainText("Cambios guardados");

  await page.goto("/productos/fender-player-ii-stratocaster");
  await expect(page.locator("label[title='Edición Demo']")).toBeVisible();
  await expect(page.locator("label[title='Black']")).toHaveCount(0);
  await page.locator("label[title='Edición Demo']").click();
  await expect(page.getByTestId("product-price")).toHaveText(/2\.100\.000/);

  // Archive, then restore.
  await page.goto("/admin/productos");
  await page.getByPlaceholder("Buscar por nombre, modelo o SKU").fill("PNL-0001");
  await page.getByRole("button", { name: "Archivar Fender Player II Stratocaster" }).first().click();
  await page.getByRole("button", { name: "Restaurar Fender Player II Stratocaster" }).first().click();
  await page.goto("/productos/fender-player-ii-stratocaster");
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toBeVisible();
  expect(errors).toEqual([]);
});
