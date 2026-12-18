import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { openDB } from "./db";
import type { Item } from "./items";

const VERSION = 1;
const BLOB_KEYS = ["original", "cutout", "thumb"] as const;
type BlobRef = { path: string; type: string };
type ItemRecord = Omit<Item, (typeof BLOB_KEYS)[number]> & { blobs?: Partial<Record<(typeof BLOB_KEYS)[number], BlobRef>> };
type Data = {
  format: "mycloset";
  version: number;
  exportedAt: string;
  profile?: unknown;
  invCounter: number;
  items: ItemRecord[];
  outfits: unknown[];
};

const ext = (type: string) => ({ "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg" })[type] ?? "bin";

/** Todo el ropero en un zip: data.json + images/. */
export async function exportBackup(): Promise<Blob> {
  const db = await openDB();
  const items = ((await db.getAll("items")) as Item[]).filter((i) => !i.deletedAt);
  const files: Record<string, Uint8Array> = {};
  const records: ItemRecord[] = [];
  for (const it of items) {
    const rec: ItemRecord = { ...it };
    for (const k of BLOB_KEYS) {
      const b = it[k];
      delete (rec as Partial<Item>)[k];
      if (!b) continue;
      const path = `images/${it.id}-${k}.${ext(b.type)}`;
      files[path] = new Uint8Array(await b.arrayBuffer());
      (rec.blobs ??= {})[k] = { path, type: b.type };
    }
    records.push(rec);
  }
  const data: Data = {
    format: "mycloset",
    version: VERSION,
    exportedAt: new Date().toISOString(),
    profile: await db.get("meta", "profile"),
    invCounter: (await db.get("meta", "invCounter")) ?? 0,
    items: records,
    outfits: await db.getAll("outfits"),
  };
  files["data.json"] = strToU8(JSON.stringify(data));
  // Las imágenes ya vienen comprimidas: guardarlas sin recomprimir es más rápido en el teléfono.
  return new Blob([zipSync(files, { level: 0 })], { type: "application/zip" });
}

async function read(file: Blob): Promise<{ data: Data; files: Record<string, Uint8Array> }> {
  let files: Record<string, Uint8Array>;
  let data: Data;
  try {
    files = unzipSync(new Uint8Array(await file.arrayBuffer()));
    data = JSON.parse(strFromU8(files["data.json"]));
  } catch {
    throw new Error("No es una copia de MyCloset");
  }
  if (data?.format !== "mycloset" || !Array.isArray(data.items)) throw new Error("No es una copia de MyCloset");
  if (data.version > VERSION) throw new Error("Es una copia de una versión más nueva de MyCloset. Actualizá la app.");
  return { data, files };
}

function toItem(rec: ItemRecord, files: Record<string, Uint8Array>): Item {
  const { blobs, ...rest } = rec;
  const it: Item = { ...rest };
  for (const k of BLOB_KEYS) {
    const ref = blobs?.[k];
    if (ref && files[ref.path]) it[k] = new Blob([files[ref.path] as Uint8Array<ArrayBuffer>], { type: ref.type });
  }
  return it;
}

/** replace: el ropero pasa a ser el de la copia (antes se guarda el actual para poder deshacer). merge: se suman. */
export async function importBackup(file: Blob, mode: "replace" | "merge"): Promise<{ items: number }> {
  const { data, files } = await read(file); // valida antes de tocar nada
  const incoming = data.items.map((r) => toItem(r, files));
  const snapshot = mode === "replace" ? await exportBackup() : undefined;

  const db = await openDB();
  const tx = db.transaction(["items", "outfits", "meta"], "readwrite");
  const items = tx.objectStore("items");
  const meta = tx.objectStore("meta");
  if (mode === "replace") {
    await items.clear();
    await tx.objectStore("outfits").clear();
    for (const it of incoming) await items.put(it);
    if (data.profile) await meta.put(data.profile, "profile");
    await meta.put(Math.max(data.invCounter, ...incoming.map((i) => i.inv), 0), "invCounter");
    await meta.put(snapshot, "preImportBackup");
  } else {
    const existing = (await items.getAll()) as Item[];
    const byId = new Map(existing.map((i) => [i.id, i]));
    const usedInv = new Map(existing.map((i) => [i.inv, i.id]));
    let counter = Math.max((await meta.get("invCounter")) ?? 0, data.invCounter, ...existing.map((i) => i.inv), 0);
    for (const it of incoming) {
      const mine = byId.get(it.id);
      if (mine) {
        if (it.updatedAt > mine.updatedAt) await items.put({ ...it, inv: mine.inv });
        continue;
      }
      const owner = usedInv.get(it.inv);
      const inv = owner && owner !== it.id ? ++counter : it.inv;
      counter = Math.max(counter, inv);
      usedInv.set(inv, it.id);
      await items.put({ ...it, inv });
    }
    if (!(await meta.get("profile")) && data.profile) await meta.put(data.profile, "profile");
    await meta.put(counter, "invCounter");
  }
  await tx.done;
  return { items: incoming.length };
}

export async function hasUndoImport(): Promise<boolean> {
  return !!(await (await openDB()).get("meta", "preImportBackup"));
}

export async function undoImport(): Promise<void> {
  const db = await openDB();
  const snap: Blob | undefined = await db.get("meta", "preImportBackup");
  if (!snap) return;
  await importBackup(snap, "replace");
  await db.delete("meta", "preImportBackup");
}

export async function markBackedUp(): Promise<void> {
  await (await openDB()).put("meta", new Date().toISOString(), "lastBackupAt");
}

export async function getLastBackupAt(): Promise<string | undefined> {
  return (await openDB()).get("meta", "lastBackupAt");
}

const DAY = 86_400_000;
export function needsBackupReminder(items: { createdAt: string }[], lastBackupAt: string | undefined, now = new Date()): boolean {
  if (items.length === 0) return false;
  if (!lastBackupAt) return items.length >= 5;
  const since = items.filter((i) => i.createdAt > lastBackupAt).length;
  return now.getTime() - new Date(lastBackupAt).getTime() > 30 * DAY || since >= 20;
}
