import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("mycloset"); q.onsuccess = q.onerror = q.onblocked = r; }));
  await page.reload();
});

async function targetsOk(page: import("@playwright/test").Page) {
  const small = await page.$$eval("button, a, input", (els) =>
    els
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => ({ t: (e as HTMLElement).innerText || e.getAttribute("aria-label") || e.id, r: e.getBoundingClientRect() }))
      .filter((x) => x.r.height < 44 || x.r.width < 44)
      .map((x) => `${x.t} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
  );
  expect(small).toEqual([]);
}

test("onboarding sin violaciones axe AA y objetivos ≥44px", async ({ page }) => {
  const axe = () => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  await page.getByLabel("¿Cómo te llamás?").fill("Ana");
  await page.waitForTimeout(600); // la habilitación del botón es una transición de 500 ms
  expect((await axe()).violations.map((v) => v.id)).toEqual([]);
  await targetsOk(page);
  await page.getByRole("button", { name: "seguir" }).click();
  await expect(page.getByRole("button", { name: "Mujer", exact: true })).toBeVisible();
  expect((await axe()).violations.map((v) => v.id)).toEqual([]);
  await targetsOk(page);
});
