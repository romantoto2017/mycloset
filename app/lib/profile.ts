import { openDB } from "./db";

export type Mannequin = "male" | "female";
export type Profile = { name: string; mannequin: Mannequin; createdAt: string };

export function normalizeName(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

export async function getProfile(): Promise<Profile | undefined> {
  return (await openDB()).get("meta", "profile");
}

export async function saveProfile(input: { name: string; mannequin: Mannequin }): Promise<Profile> {
  const name = normalizeName(input.name);
  if (!name) throw new Error("Falta el nombre");
  const db = await openDB();
  const tx = db.transaction("meta", "readwrite");
  const prev: Profile | undefined = await tx.store.get("profile");
  const profile: Profile = { name, mannequin: input.mannequin, createdAt: prev?.createdAt ?? new Date().toISOString() };
  await tx.store.put(profile, "profile");
  await tx.done;
  return profile;
}
