import { test, expect } from "@playwright/test";

test("editar perfil conserva la fecha de alta", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("mycloset"); q.onsuccess = q.onerror = q.onblocked = r; }));
  await page.reload();
  await page.getByLabel("¿Cómo te llamás?").fill("Ana");
  await page.getByRole("button", { name: "seguir" }).click();
  await page.getByRole("button", { name: "Mujer", exact: true }).click();
  await page.getByRole("button", { name: "elegir" }).click();
  await expect(page).toHaveURL(/\/ropero\/?$/, { timeout: 5000 });

  await page.goto("/perfil/");
  const alta = await page.getByTestId("alta").textContent();
  expect(alta).toMatch(/\d{2}\.\d{2}\.\d{4}/);
  await page.getByLabel("Nombre").fill("Ana M.");
  await page.getByRole("button", { name: "Hombre", exact: true }).click();
  await page.getByRole("button", { name: "guardar" }).click();
  await expect(page.getByText("Guardado")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Nombre")).toHaveValue("Ana M.");
  await expect(page.getByRole("button", { name: "Hombre", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await page.getByTestId("alta").textContent()).toBe(alta);
});
