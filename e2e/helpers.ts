import { expect, type Page } from "@playwright/test";

export async function freshProfile(page: Page, name = "Ana") {
  await page.goto("/");
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("mycloset"); q.onsuccess = q.onerror = q.onblocked = r; }));
  await page.reload();
  await page.getByLabel("¿Cómo te llamás?").fill(name);
  await page.getByRole("button", { name: "seguir" }).click();
  await page.getByRole("button", { name: "Mujer", exact: true }).click();
  await page.getByRole("button", { name: "elegir" }).click();
  await expect(page).toHaveURL(/\/ropero\/?$/, { timeout: 5000 });
}

export async function addItem(page: Page, category: string, name: string, color = "blanco", season = "Verano") {
  await page.getByRole("link", { name: "+ prenda" }).click();
  await page.getByRole("button", { name: category, exact: true }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("checkbox", { name: color, exact: true }).check();
  await page.getByRole("radio", { name: season, exact: true }).check();
  await page.getByRole("button", { name: "guardar" }).click();
  await expect(page).toHaveURL(/\/ropero\/?$/);
}
