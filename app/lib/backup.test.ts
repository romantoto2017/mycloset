import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { resetDBForTests, openDB } from "./db";
import { saveProfile, getProfile } from "./profile";
import { createItem, listItems, getItem } from "./items";
import { exportBackup, importBackup, undoImport, needsBackupReminder } from "./backup";

beforeEach(resetDBForTests);
const base = { category: "remeras", colors: [{ hex: "#ffffff", name: "blanco" }] };

describe("copia", () => {
  it("ida y vuelta: datos, perfil y bytes de imágenes", async () => {
    await saveProfile({ name: "Ana", mannequin: "female" });
    const img = new Uint8Array([1, 2, 3, 250]);
    const a = await createItem({ ...base, name: "Remera", original: new Blob([img], { type: "image/jpeg" }) });
    const file = await exportBackup();
    await resetDBForTests();
    const r = await importBackup(file, "replace");
    expect(r.items).toBe(1);
    expect((await getProfile())?.name).toBe("Ana");
    const got = (await getItem(a.id))!;
    expect(got.inv).toBe(1);
    expect(new Uint8Array(await got.original!.arrayBuffer())).toEqual(img);
    expect(got.original!.type).toBe("image/jpeg");
    expect((await createItem({ ...base, name: "Nueva" })).inv).toBe(2); // el contador viaja
  });

  it("rechaza archivos que no son copias", async () => {
    await expect(importBackup(new Blob(["{}"]), "replace")).rejects.toThrow("No es una copia de MyCloset");
    const z = zipSync({ "data.json": strToU8(JSON.stringify({ format: "otra" })) });
    await expect(importBackup(new Blob([z]), "merge")).rejects.toThrow("No es una copia de MyCloset");
  });

  it("rechaza versión más nueva sin tocar nada", async () => {
    await createItem({ ...base, name: "Mía" });
    const z = zipSync({ "data.json": strToU8(JSON.stringify({ format: "mycloset", version: 2, items: [] })) });
    await expect(importBackup(new Blob([z]), "replace")).rejects.toThrow("versión más nueva");
    expect((await listItems()).map((i) => i.name)).toEqual(["Mía"]);
  });

  it("reemplazar y deshacer vuelve al estado previo", async () => {
    await createItem({ ...base, name: "Vieja" });
    const other = await exportBackup(); // copia con "Vieja"
    await createItem({ ...base, name: "Segunda" });
    await importBackup(other, "replace");
    expect((await listItems()).map((i) => i.name)).toEqual(["Vieja"]);
    await undoImport();
    expect((await listItems()).map((i) => i.name).sort()).toEqual(["Segunda", "Vieja"]);
  });

  it("fusionar renumera inventario en conflicto y gana lo más nuevo", async () => {
    const a = await createItem({ ...base, name: "Teléfono A" }); // MC-0001
    const fileA = await exportBackup();
    await resetDBForTests();
    await createItem({ ...base, name: "Teléfono B" }); // también MC-0001, otra prenda
    await importBackup(fileA, "merge");
    const items = await listItems();
    expect(items.map((i) => i.inv).sort()).toEqual([1, 2]);
    expect(items.find((i) => i.id === a.id)!.inv).toBe(2);
    expect((await createItem({ ...base, name: "C" })).inv).toBe(3);
    const db = await openDB();
    expect(await db.get("meta", "invCounter")).toBe(3);
  });
});

describe("recordatorio", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const items = (n: number, createdAt = "2026-12-10T00:00:00Z") =>
    Array.from({ length: n }, () => ({ createdAt }));
  it("sin prendas no molesta", () => expect(needsBackupReminder([], undefined, now)).toBe(false));
  it("nunca hubo copia y ya hay 5", () => {
    expect(needsBackupReminder(items(4), undefined, now)).toBe(false);
    expect(needsBackupReminder(items(5), undefined, now)).toBe(true);
  });
  it("30 días desde la última copia", () => {
    expect(needsBackupReminder(items(1, "2026-01-01T00:00:00Z"), "2026-11-19T00:00:00Z", now)).toBe(false);
    expect(needsBackupReminder(items(1, "2026-01-01T00:00:00Z"), "2026-11-17T00:00:00Z", now)).toBe(true);
  });
  it("20 prendas nuevas desde la última copia", () => {
    expect(needsBackupReminder(items(19), "2026-12-01T00:00:00Z", now)).toBe(false);
    expect(needsBackupReminder(items(20), "2026-12-01T00:00:00Z", now)).toBe(true);
  });
});
