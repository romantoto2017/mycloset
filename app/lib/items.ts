import { openDB } from "./db";
import { normalizeName } from "./profile";
import { getCategory, type Season } from "./taxonomy";
import type { NamedColor } from "./colors";

export type Item = {
  id: string;
  inv: number;
  name: string;
  category: string;
  colors: NamedColor[];
  brand?: string;
  fabric?: string;
  size?: string;
  season?: Season;
  notes?: string;
  original?: Blob;
  cutout?: Blob;
  thumb?: Blob;
  fit?: { scale: number; dx: number; dy: number };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
};

export type ItemInput = Omit<Item, "id" | "inv" | "createdAt" | "updatedAt" | "deletedAt">;

export const invLabel = (n: number) => `MC-${String(n).padStart(4, "0")}`;

function validate(x: { name: string; category: string }) {
  const name = normalizeName(x.name);
  if (!name) throw new Error("Falta el nombre");
  if (!getCategory(x.category)) throw new Error("Categoría inválida");
  return name;
}

export async function createItem(input: ItemInput): Promise<Item> {
  const name = validate(input);
  const db = await openDB();
  const tx = db.transaction(["items", "meta"], "readwrite");
  // El contador vive en meta y solo crece: un número de inventario nunca se reutiliza.
  const inv = ((await tx.objectStore("meta").get("invCounter")) ?? 0) + 1;
  const now = new Date().toISOString();
  const item: Item = { ...input, name, id: crypto.randomUUID(), inv, createdAt: now, updatedAt: now };
  await tx.objectStore("meta").put(inv, "invCounter");
  await tx.objectStore("items").put(item);
  await tx.done;
  return item;
}

export async function getItem(id: string): Promise<Item | undefined> {
  return (await openDB()).get("items", id);
}

export async function updateItem(id: string, patch: Partial<ItemInput>): Promise<Item> {
  const db = await openDB();
  const tx = db.transaction("items", "readwrite");
  const prev: Item | undefined = await tx.store.get(id);
  if (!prev) throw new Error("La prenda no existe");
  const next: Item = { ...prev, ...patch, updatedAt: new Date().toISOString() };
  next.name = validate(next);
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function listItems(): Promise<Item[]> {
  const all: Item[] = await (await openDB()).getAll("items");
  return all.filter((i) => !i.deletedAt).sort((a, b) => b.inv - a.inv);
}

async function setDeleted(id: string, deletedAt: string | undefined) {
  const db = await openDB();
  const tx = db.transaction("items", "readwrite");
  const it: Item | undefined = await tx.store.get(id);
  if (it) await tx.store.put({ ...it, deletedAt });
  await tx.done;
}
export const softDelete = (id: string) => setDeleted(id, new Date().toISOString());
export const restore = (id: string) => setDeleted(id, undefined);

/** Borra de verdad las prendas en papelera, salvo `keep` (la que todavía se puede deshacer). */
export async function purgeDeleted(keep?: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction("items", "readwrite");
  for (const it of (await tx.store.getAll()) as Item[]) if (it.deletedAt && it.id !== keep) await tx.store.delete(it.id);
  await tx.done;
}

export type Filters = { category?: string; color?: string; season?: Season };

export function filterItems(items: Item[], f: Filters): Item[] {
  return items.filter(
    (i) =>
      (!f.category || i.category === f.category || getCategory(i.category)?.parent === f.category) &&
      (!f.color || i.colors.some((c) => c.hex === f.color)) &&
      (!f.season || i.season === f.season || i.season === "todo"),
  );
}
