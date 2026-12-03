import { expect, test, type Page } from "@playwright/test";

/** RFC-003: simulated purchase flow (product → variant → cart → checkout → confirmation). */

const STRAT = "/productos/fender-player-ii-stratocaster"; // Sunburst 2u, Polar White 1u, Black 0u

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const cartLink = (page: Page) => page.getByTestId("cart-link");
const addButton = (page: Page) => page.getByRole("button", { name: "Agregar al carrito" });

async function addStratVariants(page: Page) {
  await page.goto(STRAT);
  await addButton(page).click();
  await expect(page.getByText(/Agregaste 1 unidad de Player II Stratocaster \(3-Color Sunburst\)/)).toBeVisible();
  await page.locator("label[title='Polar White']").click();
  await addButton(page).click();
  await expect(cartLink(page)).toHaveAttribute("data-count", "2");
}

async function orderCount(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem("panelli:demo-orders");
    return raw ? (JSON.parse(raw) as { orders: unknown[] }).orders.length : 0;
  });
}

test("adds variants as separate lines, merges matching SKUs and persists", async ({ page }) => {
  const errors = trackErrors(page);
  await addStratVariants(page);
  // Same SKU again merges into the existing line.
  await page.locator("label[title='3-Color Sunburst']").click();
  await addButton(page).click();
  await expect(cartLink(page)).toHaveAttribute("data-count", "3");
  await expect(cartLink(page)).toHaveAccessibleName("Carrito, 3 unidades");

  await page.reload();
  await expect(cartLink(page)).toHaveAttribute("data-count", "3");
  await cartLink(page).click();
  await expect(page).toHaveURL(/\/carrito$/);
  const rows = page.getByTestId("cart-lines").locator("li");
  await expect(rows).toHaveCount(2);
  await expect(page.locator('[data-sku="PNL-0001-01"] [data-testid="line-qty"]')).toHaveText("2");
  await expect(page.locator('[data-sku="PNL-0001-02"]')).toContainText("Polar White");
  await expect(page.getByTestId("cart-subtotal")).toHaveText(/7\.170\.000/);
  expect(errors).toEqual([]);
});

test("cumulative quantity respects stock and sold-out variants cannot be bought", async ({ page }) => {
  await page.goto(STRAT);
  await page.locator("label[title='Polar White']").click(); // 1 in stock
  await expect(page.getByRole("button", { name: "Sumar una unidad" })).toBeDisabled();
  await addButton(page).click();
  await addButton(page).click();
  await expect(page.getByText("Ya tenés en el carrito la única unidad disponible.")).toBeVisible();
  await expect(cartLink(page)).toHaveAttribute("data-count", "1");
  await page.locator("label[title='Black']").click(); // 0 in stock
  await expect(addButton(page)).toHaveCount(0);
  await expect(page.getByText("Sin stock por el momento.")).toBeVisible();
});

test("cart quantity controls, totals and removal", async ({ page }) => {
  await addStratVariants(page);
  await page.goto("/carrito");
  const sunburst = page.locator('[data-sku="PNL-0001-01"]');
  await sunburst.getByRole("button", { name: /Sumar una unidad/ }).click();
  await expect(sunburst.getByTestId("line-qty")).toHaveText("2");
  await expect(sunburst.getByRole("button", { name: /Sumar una unidad/ })).toBeDisabled();
  await expect(sunburst.getByTestId("line-subtotal")).toHaveText(/4\.780\.000/);
  await expect(page.getByTestId("cart-subtotal")).toHaveText(/7\.170\.000/);
  await sunburst.getByRole("button", { name: /Restar una unidad/ }).click();
  await expect(page.getByTestId("cart-subtotal")).toHaveText(/4\.780\.000/);
  await page
    .locator('[data-sku="PNL-0001-02"]')
    .getByRole("button", { name: /Quitar/ })
    .click();
  await expect(page.getByTestId("cart-lines").locator("li")).toHaveCount(1);
  await expect(cartLink(page)).toHaveAttribute("data-count", "1");
});

test("empty cart offers recovery and checkout is blocked", async ({ page }) => {
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-empty")).toBeVisible();
  await expect(page.getByTestId("cart-empty").getByRole("link", { name: "Ver el catálogo" })).toBeVisible();
  await page.goto("/checkout");
  await expect(page.getByTestId("checkout-empty")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar pedido de demostración" })).toHaveCount(0);
});

test("invalid persisted cart data does not crash and stale lines block checkout", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("panelli:cart", "{roto"));
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-empty")).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem(
      "panelli:cart",
      JSON.stringify({
        version: 1,
        state: {
          lines: [
            {
              sku: "PNL-0001-01",
              productId: "pnl-0001",
              variantId: "pnl-0001-v1",
              quantity: 9,
            },
            { sku: "NO-EXISTE", productId: "x", quantity: 1 },
            {
              sku: "PNL-0001-02",
              productId: "pnl-0001",
              variantId: "pnl-0001-v2",
              quantity: -3,
            },
          ],
        },
      }),
    ),
  );
  await page.reload();
  await expect(page.getByTestId("cart-issues")).toBeVisible();
  await expect(page.getByTestId("cart-lines").locator("li")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Ir al checkout" })).toBeDisabled();
  await page.getByRole("button", { name: "Ajustar a 2" }).click();
  await page.getByRole("button", { name: /Quitar Producto no disponible/ }).click();
  await expect(page.getByRole("link", { name: "Ir al checkout" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("checkout creates exactly one demo order, clears the cart and survives refresh", async ({ page }) => {
  const errors = trackErrors(page);
  await addStratVariants(page);
  await page.goto("/carrito");
  await page.getByRole("link", { name: "Ir al checkout" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  // No personal or payment data is requested.
  await expect(page.locator("main input:not([type=radio])")).toHaveCount(0);
  await page.getByText("Envío a domicilio (simulado)").click();
  await page.getByText("Transferencia bancaria (simulada)").click();
  await expect(page.getByTestId("checkout-shipping")).toHaveText(/18\.000/);
  await expect(page.getByTestId("checkout-total")).toHaveText(/4\.798\.000/);

  const confirm = page.getByRole("button", {
    name: "Confirmar pedido de demostración",
  });
  // A rapid double activation must still produce one order.
  await confirm.dblclick();
  await expect(page).toHaveURL(/\/checkout\/confirmacion\?pedido=DEMO-/);
  await expect(page.getByTestId("order-confirmation")).toBeVisible();
  await expect(page.getByTestId("order-total")).toHaveText(/4\.798\.000/);
  await expect(page.getByText("Demostración, sin pago procesado")).toBeVisible();
  await expect(page.getByText(/Transferencia bancaria \(simulada\): no se realizó ningún cobro/)).toBeVisible();
  const id = await page.getByTestId("order-id").textContent();
  expect(await orderCount(page)).toBe(1);
  await expect(cartLink(page)).toHaveAttribute("data-count", "0");

  await page.reload();
  await expect(page.getByTestId("order-id")).toHaveText(id!);
  expect(await orderCount(page)).toBe(1);
  await page.goBack();
  await expect(page.getByTestId("checkout-empty").or(page.getByTestId("cart-empty"))).toBeVisible();
  expect(await orderCount(page)).toBe(1);
  expect(errors).toEqual([]);
});

test("unknown order reference is handled", async ({ page }) => {
  await page.goto("/checkout/confirmacion?pedido=DEMO-000000-XXXXXX");
  await expect(page.getByTestId("order-missing")).toBeVisible();
  await page.goto("/checkout/confirmacion");
  await expect(page.getByTestId("order-missing")).toBeVisible();
});

test("commerce interactions do not replay homepage animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator('[data-hero="cta"]').first()).toHaveAttribute("data-anim-done", /.*/, { timeout: 5000 });
  // Client navigation only: the hero plays once per page load. The hero is a
  // store photo since RFC-005.1, so enter the product from its rail card.
  const card = page.locator(`main a[href="${STRAT}"]`).first();
  // The rail is below the fold and reveals on scroll.
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await card.click();
  await expect(page).toHaveURL(new RegExp(STRAT));
  await addButton(page).click();
  await expect(cartLink(page)).toHaveAttribute("data-count", "1");
  // Back to the home through client navigation: the hero must not run again.
  await page
    .getByRole("link", { name: /inicio/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLElement>("[data-hero][data-anim]")].filter(
        (e) => Number(getComputedStyle(e).opacity) < 0.99,
      ).length,
  );
  expect(hidden).toBe(0);
  await expect(cartLink(page)).toHaveAttribute("data-count", "1");
});
