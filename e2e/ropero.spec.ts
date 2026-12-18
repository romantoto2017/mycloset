import { test, expect } from "@playwright/test";
import { freshProfile, addItem } from "./helpers";

test("alta, filtro, edición, borrado y deshacer", async ({ page }) => {
  await freshProfile(page);
  await expect(page.getByText("Ropero · vacío")).toBeVisible();

  await addItem(page, "Remeras", "Remera blanca");
  const card = page.getByRole("link", { name: /MC-0001.*Remera blanca/ });
  await expect(card).toBeVisible();

  await page.getByRole("button", { name: "Camperas", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(page.getByText("Nada con estos filtros")).toBeVisible();
  await page.getByRole("button", { name: "Todas", exact: true }).click();
  await expect(card).toBeVisible();

  await card.click();
  await page.getByLabel("Nombre").fill("Remera de algodón");
  await page.getByRole("button", { name: "guardar" }).click();
  await expect(page.getByRole("link", { name: /MC-0001.*Remera de algodón/ })).toBeVisible();

  await page.getByRole("link", { name: /MC-0001/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "borrar" }).click();
  await expect(page.getByRole("link", { name: /MC-0001/ })).toHaveCount(0);
  await page.getByRole("button", { name: "deshacer" }).click();
  await expect(page.getByRole("link", { name: /MC-0001.*Remera de algodón/ })).toBeVisible();
});

test("la ficha no guarda sin nombre", async ({ page }) => {
  await freshProfile(page);
  await page.getByRole("link", { name: "+ prenda" }).click();
  await page.getByRole("button", { name: "Jeans", exact: true }).click();
  await expect(page.getByRole("button", { name: "guardar" })).toBeDisabled();
  await expect(page.getByText("Falta el nombre")).toBeVisible();
});
