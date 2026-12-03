import { expect, test, type Page } from "@playwright/test";
import { products } from "../../src/data/mock/products";

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("home renders hero, categories and demo notice", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("todo lo que suena");
  await expect(page.getByText(/precios y stock ilustrativos/i).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Amplificación/ }).first()).toBeAttached();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("search finds products and shows empty state", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("searchbox").filter({ visible: true }).first();
  await box.fill("stratocaster");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/productos\?q=stratocaster/);
  await expect(page.getByRole("heading", { name: "Player II Stratocaster" })).toBeVisible();
  await page.goto("/productos?q=zzzzz");
  await expect(page.getByText("No encontramos productos con estos filtros.")).toBeVisible();
});

test("filters and sorting update results via URL", async ({ page, isMobile }) => {
  await page.goto("/categorias/guitarras");
  await expect(page.getByText(/^7 productos$/)).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: /Filtrar/ }).click();
  const scope = isMobile ? page.getByRole("dialog") : page.getByRole("complementary", { name: "Filtros" });
  await scope.getByLabel(/^Gibson/).check();
  await expect(page).toHaveURL(/marca=gibson/);
  await expect(page.getByText(/^2 productos$/)).toBeVisible();
  await scope.getByLabel(/Solo con stock/).check();
  await expect(page).toHaveURL(/stock=1/);
  if (isMobile) await page.getByRole("button", { name: /^Ver \d+ producto/ }).click();
  await expect(page.getByRole("link", { name: "Quitar filtro Gibson" })).toBeVisible();
  await page.getByRole("link", { name: "Limpiar filtros" }).click();
  await expect(page.getByText(/^7 productos$/)).toBeVisible();

  await page.goto("/productos?orden=precio-asc");
  const prices = await page.locator("main ul li article .tabular").allTextContents();
  const nums = prices.map((p) => Number(p.replace(/\D/g, "")));
  expect(nums).toEqual([...nums].sort((a, b) => a - b));
});

test("every product detail route renders", async ({ page }) => {
  for (const p of products) {
    const res = await page.goto(`/productos/${p.slug}`);
    expect(res?.status(), p.slug).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.model);
  }
});

test("out-of-stock products expose no purchase action", async ({ page }) => {
  await page.goto("/productos/vox-ac15c1");
  await expect(page.getByText("Sin stock por el momento.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toHaveCount(0);
});

test("variant selection updates SKU and gallery opens", async ({ page }) => {
  await page.goto("/productos/fender-player-ii-stratocaster");
  await page.getByText("Polar White", { exact: false }).first().click({ force: true });
  await expect(page.getByText("SKU PNL-0001-02")).toBeVisible();
  await page.getByRole("button", { name: "Ampliar" }).click();
  await expect(page.getByRole("dialog", { name: /Imagen ampliada/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /Imagen ampliada/ })).toBeHidden();
});

test("navigation menu opens and closes with keyboard", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page.getByRole("button", { name: /Bajos/ }).click();
    await expect(page.getByRole("button", { name: "Volver" })).toBeVisible();
    await page.getByRole("link", { name: /Ver los 3 productos/ }).click();
    await expect(page).toHaveURL(/\/categorias\/bajos/);
  } else {
    const trigger = page.getByRole("button", { name: "Guitarras" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  }
});

test("internal links resolve", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page.$$eval("a[href^='/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
  }
});
