import { expect, test, type Page } from "@playwright/test";

/**
 * RFC-003.1 motion: animated content must never stay hidden, reduced motion
 * must show everything immediately, and catalog results are never animated.
 */

const ANIMATED = "[data-anim], [data-anim-mask]";

async function hiddenAnimated(page: Page) {
  return page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)].filter((el) => {
      const s = getComputedStyle(el);
      return Number(s.opacity) < 0.99 || s.visibility === "hidden" || s.clipPath.includes("100%");
    }).length;
  }, ANIMATED);
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) {
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(80);
  }
}

test("reduced motion: no motion flag and every animated element visible at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", /.*/);
  expect(await page.locator(ANIMATED).count()).toBeGreaterThan(10);
  // Checked immediately and without scrolling: nothing waits for a trigger.
  expect(await hiddenAnimated(page)).toBe(0);
  await expect(page.getByRole("link", { name: /Ver guitarras/ })).toBeVisible();
});

test("motion: hero finishes its entrance and scroll reveals end visible", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion-ready", /.*/);
  await expect(page.locator('[data-hero="cta"]').first()).toHaveAttribute("data-anim-done", /.*/, { timeout: 5000 });
  await scrollThrough(page);
  await expect
    .poll(() => page.locator("[data-anim]:not([data-anim-done])").count(), { timeout: 5000 })
    .toBe(0);
  await expect.poll(() => hiddenAnimated(page), { timeout: 3000 }).toBe(0);
  expect(errors).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("home content is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-motion", /.*/);
    expect(await hiddenAnimated(page)).toBe(0);
  });
});

test("catalog results are not animated", async ({ page }) => {
  await page.goto("/productos");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.locator("main " + ANIMATED.replace(", ", ", main ")).count()).toBe(0);
});

test.describe("partial motion failure (RFC-005)", () => {
  test("a failing island reveals its own content while the others keep animating", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // Make only the "campaign" islands throw during setup (they are the only ones querying [data-anim-zoom]).
    await page.addInitScript(() => {
      const qsa = Element.prototype.querySelectorAll;
      Element.prototype.querySelectorAll = function (this: Element, sel: string) {
        if (sel === "[data-anim-zoom]") throw new Error("simulated island failure");
        return qsa.call(this, sel);
      } as typeof Element.prototype.querySelectorAll;
    });
    await page.goto("/");
    await expect(page.locator('[data-motion-island="failed"]').first()).toBeAttached();
    const failed = page.locator('[data-motion-island="failed"]');
    expect(await failed.count()).toBeGreaterThan(0);
    // Failed islands: every animated element is marked done and visible right away, without scrolling.
    await expect
      .poll(() => failed.locator("[data-anim]:not([data-anim-done]), [data-anim-mask]:not([data-anim-done])").count())
      .toBe(0);
    // Successful islands keep their animation: the hero finishes its entrance,
    // and a below-the-fold reveal is still pending until it is scrolled to.
    await expect(page.locator('[data-motion-island="ready"]').first()).toBeAttached();
    await expect(page.locator('[data-hero="cta"]').first()).toHaveAttribute("data-anim-done", /.*/, { timeout: 5000 });
    await page.waitForTimeout(2700); // past the early failsafe
    expect(await page.locator('[data-motion-island="ready"] [data-anim]:not([data-anim-done])').count()).toBeGreaterThan(0);
    await scrollThrough(page);
    await expect.poll(() => hiddenAnimated(page), { timeout: 5000 }).toBe(0);
    expect(errors).toEqual([]);
  });

  test("animated content outside any ready island is revealed by the failsafe", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const orphan = document.createElement("p");
        orphan.dataset.anim = "";
        orphan.id = "orphan";
        orphan.textContent = "Contenido sin isla";
        document.body.prepend(orphan);
      });
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "1");
    await expect(page.locator("#orphan")).toHaveAttribute("data-anim-done", "", { timeout: 4000 });
    await expect(page.locator("#orphan")).toHaveCSS("opacity", "1");
    // Motion stays enabled for the islands that did start.
    await expect(page.locator("html")).toHaveAttribute("data-motion", "1");
  });

  test("client-side navigation back to the home leaves nothing hidden", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion-ready", /.*/);
    await page.getByRole("link", { name: "Todo el catálogo" }).first().click();
    await expect(page).toHaveURL(/\/productos$/);
    await page.getByRole("link", { name: /PANELLI, inicio/ }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await scrollThrough(page);
    await expect.poll(() => hiddenAnimated(page), { timeout: 5000 }).toBe(0);
  });
});
