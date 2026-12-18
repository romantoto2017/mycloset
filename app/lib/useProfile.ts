"use client";
import { useEffect, useState } from "react";
import { getProfile, type Profile } from "./profile";

export type ProfileState =
  | { status: "loading" }
  | { status: "none" }
  | { status: "ready"; profile: Profile }
  | { status: "error" };

export function useProfile(): ProfileState {
  const [s, set] = useState<ProfileState>({ status: "loading" });
  useEffect(() => {
    getProfile()
      .then((p) => set(p ? { status: "ready", profile: p } : { status: "none" }))
      .catch(() => set({ status: "error" }));
  }, []);
  return s;
}

export const STORAGE_ERROR = "No se pudo guardar en este teléfono. Revisá que no estés en navegación privada.";

/** 18.12.2026 */
export function atelierDate(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}
