"use client";
import { useState } from "react";
import type { Mannequin } from "@/app/lib/profile";
import SpotlightChoice from "./SpotlightChoice";

export default function MannequinStep({
  onBack,
  onChoose,
  busy,
}: {
  onBack: () => void;
  onChoose: (m: Mannequin) => void;
  busy: boolean;
}) {
  const [value, setValue] = useState<Mannequin | null>(null);
  return (
    <div className="step">
      <h1 className="ask mono">Elegí tu maniquí</h1>
      <p className="help mono muted">Es el que va a vestir tu ropa.</p>
      <SpotlightChoice value={value} onChange={setValue} />
      <div className="step-actions">
        <button className="btn btn--ghost" type="button" onClick={onBack}>
          ← volver
        </button>
        <button className="btn" type="button" disabled={!value || busy} onClick={() => value && onChoose(value)}>
          elegir
        </button>
      </div>
    </div>
  );
}
