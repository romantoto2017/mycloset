import { test, expect, type Page } from "@playwright/test";

const litOpacity = (page: Page, label: string) =>
  page
    .getByRole("button", { name: label, exact: true })
    .locator("img.lit")
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("mycloset"); q.onsuccess = q.onerror = q.onblocked = r; }));
  await page.reload();
});

test("camino feliz: nombre → reflector → ropero, y persiste", async ({ page }) => {
  await page.getByLabel("¿Cómo te llamás?").fill("Ana");
  await page.getByRole("button", { name: "seguir" }).click();

  await page.getByRole("button", { name: "Mujer", exact: true }).hover();
  await page.waitForTimeout(1100);
  expect(await litOpacity(page, "Mujer")).toBeCloseTo(1, 1);
  expect(await litOpacity(page, "Hombre")).toBeCloseTo(0, 1);

  await page.getByRole("button", { name: "Mujer", exact: true }).click();
  await page.getByRole("button", { name: "elegir" }).click();
  await expect(page).toHaveURL(/\/ropero\/?$/, { timeout: 5000 });
  await page.reload();
  await expect(page).toHaveURL(/\/ropero\/?$/);
  await expect(page.getByText("Ana")).toBeVisible();
});

test("nombre de solo espacios no deja seguir", async ({ page }) => {
  await page.getByLabel("¿Cómo te llamás?").fill("   ");
  await expect(page.getByRole("button", { name: "seguir" })).toBeDisabled();
  await expect(page.getByText("Falta el nombre")).toBeVisible();
});

test("teclado: Tab hasta Hombre y Enter lo elige", async ({ page }) => {
  await page.getByLabel("¿Cómo te llamás?").fill("Leo");
  await page.keyboard.press("Enter");
  const hombre = page.getByRole("button", { name: "Hombre", exact: true });
  await expect(hombre).toBeVisible();
  for (let i = 0; i < 6 && !(await hombre.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await expect(hombre).toHaveAttribute("aria-pressed", "true");
});

test("recargar a mitad vuelve al paso 1", async ({ page }) => {
  await page.getByLabel("¿Cómo te llamás?").fill("Ana");
  await page.getByRole("button", { name: "seguir" }).click();
  await expect(page.getByRole("button", { name: "Hombre", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("¿Cómo te llamás?")).toBeVisible();
});
