"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import Ficha from "./Ficha";
import { getItem, softDelete, updateItem, type Item } from "@/app/lib/items";
import "./prenda.css";

export default function Prenda() {
  const router = useRouter();
  const [item, setItem] = useState<Item | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id") ?? "";
    getItem(id).then((it) => setItem(it && !it.deletedAt ? it : null), () => setItem(null));
  }, []);

  if (item === undefined) return <main className="sheet" aria-busy="true" />;
  return (
    <main className="sheet">
      <Header sheet="ficha" right={<Link href="/ropero/">← ropero</Link>} />
      {item === null ? (
        <p className="alert" role="alert">Esta prenda no existe (quizás se borró).</p>
      ) : (
        <Ficha
          category={item.category}
          initial={item}
          busy={busy}
          error={error}
          onSave={async (input) => {
            setBusy(true);
            try {
              await updateItem(item.id, input);
              router.push("/ropero/");
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}
          onDelete={async () => {
            if (!confirm(`¿Borrar "${item.name}"?`)) return;
            await softDelete(item.id);
            router.push(`/ropero/?borrada=${item.id}`);
          }}
        />
      )}
    </main>
  );
}
