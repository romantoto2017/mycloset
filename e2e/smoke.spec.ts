import { test, expect } from "@playwright/test";

test("base: idioma y fondo blanco roto", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('html[lang="es"]')).toHaveCount(1);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(244, 242, 236)");
});
