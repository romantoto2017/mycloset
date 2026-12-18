import { describe, it, expect } from "vitest";
import { CATEGORIES, categoryLabel, SEASONS } from "./taxonomy";
import { COLORS } from "./colors";

describe("taxonomía", () => {
  it("22 del pedido con joyería abierta en 4 = 25, ids únicos", () => {
    expect(CATEGORIES).toHaveLength(25);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(25);
  });
  it("todas con ángulo y grupo", () => {
    for (const c of CATEGORIES) {
      expect(["top", "front"]).toContain(c.angle);
      expect(c.group).toBeTruthy();
    }
  });
  it("multipieza: calzado y aros sí, remeras no", () => {
    const m = (id: string) => CATEGORIES.find((c) => c.id === id)!.multiPiece;
    expect(m("championes")).toBe(true);
    expect(m("aros")).toBe(true);
    expect(m("remeras")).toBe(false);
  });
  it("joyería agrupa 4 subcategorías", () => {
    expect(CATEGORIES.filter((c) => c.parent === "joyeria").map((c) => c.id).sort()).toEqual(
      ["anillos", "aros", "collares", "pulseras"],
    );
    expect(categoryLabel("championes")).toBe("Championes");
  });
  it("estaciones", () => {
    expect(SEASONS.map((s) => s.id)).toEqual(["verano", "invierno", "media", "todo"]);
  });
});

describe("paleta", () => {
  it("hex válidos y nombres únicos", () => {
    expect(COLORS.length).toBeGreaterThanOrEqual(30);
    for (const c of COLORS) expect(c.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(COLORS.map((c) => c.name)).size).toBe(COLORS.length);
  });
});

import { FILTER_CATEGORIES } from "./taxonomy";
it("el filtro reemplaza las 4 subcategorías por Joyería, en su lugar", () => {
  const ids = FILTER_CATEGORIES.map((f) => f.id);
  expect(ids).toHaveLength(22);
  expect(ids.indexOf("joyeria")).toBe(ids.indexOf("cinturones") + 1);
});
