import { test, expect } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { freshProfile, addItem } from "./helpers";

// Ruta sin acentos: con caracteres no ASCII en la ruta, setInputFiles de Playwright no carga el archivo.
const tmp = (name: string) => path.join(os.tmpdir(), `mycloset-e2e-${process.pid}-${name}`);

test("exportar e importar reemplazando recupera el ropero", async ({ page }) => {
  await freshProfile(page, "Ana");
  await addItem(page, "Remeras", "Remera blanca");
  await page.goto("/perfil/");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "exportar copia" }).click();
  const file = tmp("ropero.mycloset");
  await (await dl).saveAs(file);
  expect(fs.statSync(file).size).toBeGreaterThan(100);
  await expect(page.getByTestId("ultima-copia")).not.toHaveText("nunca");

  await freshProfile(page, "Otra");
  await page.goto("/perfil/");
  await page.getByLabel("importar copia").setInputFiles(file);
  await page.getByRole("button", { name: "reemplazar mi ropero" }).click();
  await expect(page.getByText("Copia importada: 1 prenda")).toBeVisible();
  await page.goto("/ropero/");
  await expect(page.getByRole("link", { name: /MC-0001.*Remera blanca/ })).toBeVisible();
});

test("archivo inválido avisa y no toca nada", async ({ page }) => {
  await freshProfile(page);
  await page.goto("/perfil/");
  const bad = tmp("x.mycloset");
  fs.writeFileSync(bad, "hola");
  await page.getByLabel("importar copia").setInputFiles(bad);
  await page.getByRole("button", { name: "sumar a mi ropero" }).click();
  await expect(page.locator(".copia").getByRole("alert")).toContainText("No es una copia de MyCloset");
});
