"use client";
import { useState } from "react";
import { normalizeName } from "@/app/lib/profile";

export default function NameStep({ initial, onNext }: { initial: string; onNext: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const empty = normalizeName(name) === "";
  return (
    <form
      className="step"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty) onNext(normalizeName(name));
      }}
    >
      <label className="ask mono" htmlFor="name">
        ¿Cómo te llamás?
      </label>
      <input
        id="name"
        className="name-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="given-name"
        autoCapitalize="words"
        enterKeyHint="next"
        maxLength={40}
        autoFocus
        aria-describedby="name-help"
      />
      <p id="name-help" className="help mono muted" aria-live="polite">
        {empty ? "Falta el nombre" : "Así va a figurar en tu etiqueta."}
      </p>
      <div className="step-actions">
        <button className="btn" type="submit" disabled={empty}>
          seguir
        </button>
      </div>
    </form>
  );
}
