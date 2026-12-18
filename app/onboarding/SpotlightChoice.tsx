"use client";
import { useState } from "react";
import type { Mannequin } from "@/app/lib/profile";

const OPTIONS: { id: Mannequin; label: string }[] = [
  { id: "male", label: "Hombre" },
  { id: "female", label: "Mujer" },
];

/** Dos cuartos a oscuras; el reflector del que se señala se enciende y el otro queda en penumbra. */
export default function SpotlightChoice({
  value,
  onChange,
  compact = false,
}: {
  value: Mannequin | null;
  onChange: (m: Mannequin) => void;
  compact?: boolean;
}) {
  const [pointed, setPointed] = useState<Mannequin | null>(null);
  const lit = pointed ?? value;
  return (
    <div className={`spot-choice${compact ? " spot-choice--compact" : ""}`} onPointerLeave={() => setPointed(null)}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          className="spot"
          aria-pressed={value === o.id}
          aria-label={o.label}
          data-lit={lit === o.id}
          onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(o.id)}
          onFocus={() => setPointed(o.id)}
          onBlur={() => setPointed(null)}
          onClick={() => onChange(o.id)}
        >
          <span className="spot-room">
            <img className="dark" src={`/mannequin/${o.id}/dark.webp`} alt="" width={1080} height={1920} />
            <img className="lit" src={`/mannequin/${o.id}/lit.webp`} alt="" width={1080} height={1920} />
          </span>
          <span className="spot-label mono" aria-hidden="true">
            {o.label}
            {value === o.id && <span className="spot-mark"> — elegido</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
