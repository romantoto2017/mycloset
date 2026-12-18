"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import Ficha from "../Ficha";
import { createItem } from "@/app/lib/items";
import { CATEGORIES, type Group } from "@/app/lib/taxonomy";
import "../prenda.css";

const GROUPS: [string, (c: (typeof CATEGORIES)[number]) => boolean][] = [
  ["Torso", (c) => c.group === "torso-interior" || c.group === "torso-exterior"],
  ["Piernas", (c) => c.group === "piernas"],
  ["Pies", (c) => c.group === "pies"],
  ["Cabeza", (c) => c.group === ("cabeza" as Group) && !c.parent],
  ["Accesorios", (c) => c.group === "accesorios" && !c.parent],
  ["Joyería", (c) => c.parent === "joyeria"],
];

export default function Nueva() {
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <main className="sheet">
      <Header sheet={category ? "alta de prenda · ficha" : "alta de prenda · categoría"} right={<Link href="/ropero/">cancelar</Link>} />
      {!category ? (
        <div className="step">
          <h1 className="ask mono">¿Qué es?</h1>
          {GROUPS.map(([title, f]) => (
            <section key={title} className="cat-group">
              <h2 className="field-label mono">{title}</h2>
              <div className="cat-grid">
                {CATEGORIES.filter(f).map((c) => (
                  <button key={c.id} type="button" className="cat" onClick={() => setCategory(c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Ficha
          category={category}
          busy={busy}
          error={error}
          onSave={async (input) => {
            setBusy(true);
            try {
              await createItem(input);
              router.push("/ropero/");
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}
        />
      )}
    </main>
  );
}
