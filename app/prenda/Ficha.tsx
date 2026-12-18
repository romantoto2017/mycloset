"use client";
import { useState } from "react";
import { COLORS, type NamedColor } from "@/app/lib/colors";
import { invLabel, type Item, type ItemInput } from "@/app/lib/items";
import { normalizeName } from "@/app/lib/profile";
import { CATEGORIES, SEASONS, categoryLabel, type Season } from "@/app/lib/taxonomy";

type Props = {
  category: string;
  initial?: Item;
  busy?: boolean;
  error?: string;
  onSave: (input: ItemInput) => void;
  onDelete?: () => void;
};

/** Ficha de atelier: nombre obligatorio, categoría de la taxonomía, colores de la paleta y campos opcionales. */
export default function Ficha({ category: cat0, initial, busy, error, onSave, onDelete }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? cat0);
  const [colors, setColors] = useState<NamedColor[]>(initial?.colors ?? []);
  const [season, setSeason] = useState<Season | undefined>(initial?.season);
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [fabric, setFabric] = useState(initial?.fabric ?? "");
  const [size, setSize] = useState(initial?.size ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const empty = normalizeName(name) === "";
  const opt = (s: string) => s.trim() || undefined;

  return (
    <form
      className="ficha"
      onSubmit={(e) => {
        e.preventDefault();
        if (empty) return;
        onSave({
          name, category, colors, season,
          brand: opt(brand), fabric: opt(fabric), size: opt(size), notes: opt(notes),
          original: initial?.original, cutout: initial?.cutout, thumb: initial?.thumb, fit: initial?.fit,
        });
      }}
    >
      <div className="tag ficha-tag">
        <p className="ficha-inv mono">{initial ? invLabel(initial.inv) : "MC-····"}</p>

        <label className="field">
          <span className="field-label mono">Nombre</span>
          <input className="field-input field-input--big" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-describedby="ficha-help" autoFocus={!initial} />
        </label>
        <p id="ficha-help" className="help mono muted" aria-live="polite">{empty ? "Falta el nombre" : ""}</p>

        {initial ? (
          <label className="field">
            <span className="field-label mono">Categoría</span>
            <select className="field-input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
        ) : (
          <div className="field">
            <span className="field-label mono">Categoría</span>
            <span className="field-value">{categoryLabel(category)}</span>
          </div>
        )}

        <fieldset className="field">
          <legend className="field-label mono">Color</legend>
          <div className="swatches">
            {COLORS.map((c) => {
              const on = colors.some((x) => x.hex === c.hex);
              return (
                <label key={c.hex} className="swatch" title={c.name}>
                  <input
                    type="checkbox"
                    className="overlay-input"
                    aria-label={c.name}
                    checked={on}
                    onChange={() => setColors(on ? colors.filter((x) => x.hex !== c.hex) : [...colors, c])}
                  />
                  <span className="swatch-chip" style={{ background: c.hex }} />
                </label>
              );
            })}
          </div>
          <p className="help mono muted">{colors.map((c) => c.name).join(", ") || "Sin color"}</p>
        </fieldset>

        <fieldset className="field">
          <legend className="field-label mono">Estación</legend>
          <div className="chips">
            {SEASONS.map((s) => (
              <label key={s.id} className="chip">
                <input type="radio" name="season" className="overlay-input" checked={season === s.id} onChange={() => setSeason(s.id)} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {(
          [
            ["Marca", brand, setBrand],
            ["Tela / composición", fabric, setFabric],
            ["Talle", size, setSize],
          ] as const
        ).map(([label, v, set]) => (
          <label key={label} className="field">
            <span className="field-label mono">{label}</span>
            <input className="field-input" value={v} maxLength={80} onChange={(e) => set(e.target.value)} />
          </label>
        ))}
        <label className="field">
          <span className="field-label mono">Notas</span>
          <textarea className="field-input" rows={2} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      <div className="step-actions">
        {onDelete && (
          <button type="button" className="btn btn--ghost" onClick={onDelete}>
            borrar
          </button>
        )}
        <button className="btn" type="submit" disabled={empty || busy}>
          guardar
        </button>
      </div>
    </form>
  );
}
