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
