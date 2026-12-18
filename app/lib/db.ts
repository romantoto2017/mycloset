import { openDB as idbOpen, deleteDB, type IDBPDatabase } from "idb";

const NAME = "mycloset";
let dbp: Promise<IDBPDatabase> | null = null;

/** Base única de la app. Los tres almacenes se crean ya en v1 para no migrar después. */
export function openDB(): Promise<IDBPDatabase> {
  dbp ??= idbOpen(NAME, 1, {
    upgrade(db) {
      db.createObjectStore("items", { keyPath: "id" });
      db.createObjectStore("outfits", { keyPath: "id" });
      db.createObjectStore("meta");
    },
  }).catch((e) => {
    dbp = null; // reintentable
    throw e;
  });
  return dbp;
}

export async function resetDBForTests(): Promise<void> {
  if (dbp) (await dbp).close();
  dbp = null;
  await deleteDB(NAME);
}
