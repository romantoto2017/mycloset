import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { resetDBForTests } from "./db";
import { createItem, updateItem, getItem, listItems, softDelete, restore, purgeDeleted, invLabel, filterItems, type Item } from "./items";

beforeEach(resetDBForTests);

const base = { category: "remeras", colors: [{ hex: "#ffffff", name: "blanco" }] };

describe("prendas", () => {
  it("numera 1,2,3 y no reutiliza tras borrar y purgar", async () => {
    const a = await createItem({ ...base, name: "A" });
    const b = await createItem({ ...base, name: "B" });
    const c = await createItem({ ...base, name: "C" });
    expect([a.inv, b.inv, c.inv]).toEqual([1, 2, 3]);
    await softDelete(c.id);
    await purgeDeleted();
    expect(await getItem(c.id)).toBeUndefined();
    expect((await createItem({ ...base, name: "D" })).inv).toBe(4);
  });

  it("valida nombre y categoría", async () => {
    await expect(createItem({ ...base, name: "  " })).rejects.toThrow("Falta el nombre");
    await expect(createItem({ ...base, name: "X", category: "pijamas" })).rejects.toThrow("Categoría inválida");
    const it = await createItem({ ...base, name: "X" });
    await expect(updateItem(it.id, { name: " " })).rejects.toThrow("Falta el nombre");
  });

  it("guarda blobs y actualiza", async () => {
    const it = await createItem({ ...base, name: "Remera", original: new Blob(["abc"], { type: "image/jpeg" }) });
    const up = await updateItem(it.id, { name: "Remera blanca", season: "verano" });
    expect(up.name).toBe("Remera blanca");
    expect(up.inv).toBe(it.inv);
    const got = (await getItem(it.id))!;
    expect(await got.original!.text()).toBe("abc");
    expect(got.updatedAt >= it.updatedAt).toBe(true);
  });

  it("borrado suave: listItems oculta, restore devuelve, orden por inv desc", async () => {
    const a = await createItem({ ...base, name: "A" });
    const b = await createItem({ ...base, name: "B" });
    await softDelete(a.id);
    expect((await listItems()).map((x) => x.name)).toEqual(["B"]);
    await restore(a.id);
    expect((await listItems()).map((x) => x.name)).toEqual(["B", "A"]);
    expect(b.inv).toBe(2);
  });

  it("invLabel", () => {
    expect(invLabel(7)).toBe("MC-0007");
    expect(invLabel(12345)).toBe("MC-12345");
  });
});

describe("filtros", () => {
  const mk = (category: string, hex: string, season?: Item["season"]) =>
    ({ id: category + hex, inv: 1, name: "x", category, colors: [{ hex, name: hex }], season, createdAt: "", updatedAt: "" }) as Item;
  const items = [mk("remeras", "#fff", "verano"), mk("aros", "#d4af37"), mk("camperas", "#111", "invierno"), mk("jeans", "#111", "todo")];
  it("joyería abarca subcategorías", () => {
    expect(filterItems(items, { category: "joyeria" }).map((i) => i.category)).toEqual(["aros"]);
  });
  it("color y estación se combinan; 'todo el año' entra en cualquier estación", () => {
    expect(filterItems(items, { color: "#111", season: "invierno" }).map((i) => i.category)).toEqual(["camperas", "jeans"]);
    expect(filterItems(items, { season: "verano" }).map((i) => i.category)).toEqual(["remeras", "jeans"]);
  });
});
