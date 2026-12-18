import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { getProfile, saveProfile, normalizeName } from "./profile";
import { resetDBForTests } from "./db";

beforeEach(async () => {
  await resetDBForTests();
});

describe("perfil", () => {
  it("base vacía → sin perfil", async () => {
    expect(await getProfile()).toBeUndefined();
  });

  it("guarda con nombre recortado y fecha ISO", async () => {
    const p = await saveProfile({ name: "  Ana  ", mannequin: "female" });
    expect(p.name).toBe("Ana");
    expect(p.mannequin).toBe("female");
    expect(new Date(p.createdAt).toISOString()).toBe(p.createdAt);
    expect(await getProfile()).toEqual(p);
  });

  it("nombre de solo espacios lanza 'Falta el nombre'", async () => {
    await expect(saveProfile({ name: "   ", mannequin: "male" })).rejects.toThrow("Falta el nombre");
  });

  it("volver a guardar conserva la fecha de alta", async () => {
    const a = await saveProfile({ name: "Ana", mannequin: "female" });
    await new Promise((r) => setTimeout(r, 5));
    const b = await saveProfile({ name: "Ana M.", mannequin: "male" });
    expect(b.createdAt).toBe(a.createdAt);
    expect(b.name).toBe("Ana M.");
    expect(b.mannequin).toBe("male");
  });

  it("normalizeName colapsa espacios", () => {
    expect(normalizeName("  Ana   María ")).toBe("Ana María");
  });
});
