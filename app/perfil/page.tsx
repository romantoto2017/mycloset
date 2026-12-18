"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import SpotlightChoice from "@/app/onboarding/SpotlightChoice";
import Copia from "./Copia";
import { getProfile, normalizeName, saveProfile, type Mannequin } from "@/app/lib/profile";
import { atelierDate, STORAGE_ERROR, useProfile } from "@/app/lib/useProfile";
import "@/app/onboarding/onboarding.css";
import "@/app/prenda/prenda.css";

export default function Perfil() {
  const state = useProfile();
  const router = useRouter();
  const [name, setName] = useState("");
  const [mannequin, setMannequin] = useState<Mannequin | null>(null);
  const [msg, setMsg] = useState<"" | "saved" | "error">("");
  const [createdAt, setCreatedAt] = useState("");

  // Tras importar una copia el perfil puede cambiar: se vuelve a leer.
  const reload = () =>
    getProfile().then((p) => {
      if (!p) return;
      setName(p.name);
      setMannequin(p.mannequin);
      setCreatedAt(p.createdAt);
    });

  useEffect(() => {
    if (state.status === "none") router.replace("/");
    if (state.status === "ready") {
      setName(state.profile.name);
      setMannequin(state.profile.mannequin);
      setCreatedAt(state.profile.createdAt);
    }
  }, [state, router]);

  if (state.status !== "ready" || !mannequin) return <main className="sheet" aria-busy="true" />;
  const empty = normalizeName(name) === "";

  return (
    <main className="sheet">
      <Header sheet="perfil" right={<Link href="/ropero/">← ropero</Link>} />
      <form
        className="step"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await saveProfile({ name, mannequin });
            setMsg("saved");
          } catch {
            setMsg("error");
          }
        }}
      >
        <div className="tag mono profile-tag">
          <label htmlFor="pname" className="muted">Nombre</label>
          <input
            id="pname"
            className="name-input"
            value={name}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value);
              setMsg("");
            }}
          />
          <span className="muted">Alta</span>
          <span data-testid="alta">{atelierDate(createdAt || state.profile.createdAt)}</span>
        </div>
        <p className="help mono muted">Maniquí</p>
        <SpotlightChoice
          compact
          value={mannequin}
          onChange={(m) => {
            setMannequin(m);
            setMsg("");
          }}
        />
        <p className="help mono" aria-live="polite" role={msg === "error" ? "alert" : undefined}>
          {empty ? "Falta el nombre" : msg === "saved" ? "Guardado" : msg === "error" ? STORAGE_ERROR : ""}
        </p>
        <div className="step-actions">
          <button className="btn" type="submit" disabled={empty}>
            guardar
          </button>
        </div>
      </form>
      <Copia onChange={reload} />
    </main>
  );
}
