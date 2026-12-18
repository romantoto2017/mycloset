"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import InstallHint from "@/app/components/InstallHint";
import { useProfile } from "@/app/lib/useProfile";
import { filterItems, invLabel, listItems, purgeDeleted, restore, type Filters, type Item } from "@/app/lib/items";
import { FILTER_CATEGORIES, SEASONS, categoryLabel } from "@/app/lib/taxonomy";
import { getLastBackupAt, needsBackupReminder } from "@/app/lib/backup";
import "../prenda/prenda.css";
import "./ropero.css";

const UNDO_MS = 5000;

function Thumb({ item }: { item: Item }) {
  const blob = item.thumb ?? item.cutout ?? item.original;
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  if (url) return <img src={url} alt="" className="card-img" />;
  return (
    <span className="card-blank mono" aria-hidden="true">
      {String(item.inv).padStart(4, "0")}
    </span>
  );
}

export default function Ropero() {
  const state = useProfile();
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [f, setF] = useState<Filters>({});
  const [undoId, setUndoId] = useState<string | null>(null);
  const [remind, setRemind] = useState(false);

  async function load() {
    const list = await listItems();
    setItems(list);
    setRemind(needsBackupReminder(list, await getLastBackupAt()));
  }

  useEffect(() => {
    if (state.status === "none") router.replace("/");
    if (state.status !== "ready") return;
    const deleted = new URLSearchParams(location.search).get("borrada");
    setUndoId(deleted);
    purgeDeleted(deleted ?? undefined).then(load);
    if (!deleted) return;
    history.replaceState(null, "", "/ropero/");
    const t = setTimeout(() => {
      setUndoId(null);
      purgeDeleted();
    }, UNDO_MS);
    return () => clearTimeout(t);
  }, [state.status, router]);

  const shown = useMemo(() => (items ? filterItems(items, f) : []), [items, f]);
  const usedColors = useMemo(() => {
    const m = new Map<string, string>();
    items?.forEach((i) => i.colors.forEach((c) => m.set(c.hex, c.name)));
    return [...m];
  }, [items]);

  if (state.status !== "ready" || !items) return <main className="sheet" aria-busy="true" />;
  const toggle = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: x[k] === v ? undefined : v }));

  return (
    <main className="sheet sheet--with-fab">
      <Header sheet={`ropero · ${items.length} ${items.length === 1 ? "prenda" : "prendas"}`} right={<Link href="/perfil/">perfil</Link>} />
      <InstallHint />
      {remind && (
        <aside className="tag mono reminder" role="note">
          Hace tiempo que no guardás una copia. <Link href="/perfil/#copia">Hacer copia</Link>
        </aside>
      )}

      {items.length === 0 ? (
        <>
          <h1 className="ask mono">Ropero · vacío</h1>
          <p className="muted">{state.profile.name}, todavía no hay prendas. Empezá por la que más usás.</p>
        </>
      ) : (
        <>
          <nav className="filters" aria-label="Filtros">
            <div className="filter-row" role="group" aria-label="Categoría">
              <button type="button" className="chip-btn" aria-pressed={!f.category} onClick={() => setF((x) => ({ ...x, category: undefined }))}>
                Todas
              </button>
              {FILTER_CATEGORIES.map((c) => (
                <button key={c.id} type="button" className="chip-btn" aria-pressed={f.category === c.id} onClick={() => toggle("category", c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
            {usedColors.length > 1 && (
              <div className="filter-row" role="group" aria-label="Color">
                {usedColors.map(([hex, name]) => (
                  <button key={hex} type="button" className="swatch-btn" aria-pressed={f.color === hex} aria-label={name} title={name} onClick={() => toggle("color", hex)}>
                    <span className="swatch-chip" style={{ background: hex }} />
                  </button>
                ))}
              </div>
            )}
            <div className="filter-row" role="group" aria-label="Estación">
              {SEASONS.filter((s) => s.id !== "todo").map((s) => (
                <button key={s.id} type="button" className="chip-btn" aria-pressed={f.season === s.id} onClick={() => toggle("season", s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </nav>

          {shown.length === 0 ? (
            <p className="muted mono">Nada con estos filtros.</p>
          ) : (
            <ul className="grid" role="list">
              {shown.map((it) => (
                <li key={it.id}>
                  <Link href={`/prenda/?id=${it.id}`} className="card" aria-label={`${invLabel(it.inv)} ${it.name}, ${categoryLabel(it.category)}`}>
                    <Thumb item={it} />
                    <span className="card-inv mono">{invLabel(it.inv)}</span>
                    <span className="card-name">{it.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Link href="/prenda/nueva/" className="btn fab">+ prenda</Link>

      {undoId && (
        <div className="toast mono" role="status">
          Prenda borrada.
          <button
            type="button"
            className="btn btn--ghost toast-btn"
            onClick={async () => {
              await restore(undoId);
              setUndoId(null);
              load();
            }}
          >
            deshacer
          </button>
        </div>
      )}
    </main>
  );
}
