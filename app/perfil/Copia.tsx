"use client";
import { useEffect, useState } from "react";
import { exportBackup, getLastBackupAt, hasUndoImport, importBackup, markBackedUp, undoImport } from "@/app/lib/backup";
import { atelierDate } from "@/app/lib/useProfile";

const plural = (n: number) => `${n} ${n === 1 ? "prenda" : "prendas"}`;

/** Exportar / importar el ropero entero. En iPhone, exportar abre la hoja de compartir (Guardar en Archivos). */
export default function Copia({ onChange }: { onChange: () => void }) {
  const [last, setLast] = useState<string | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getLastBackupAt().then(setLast);
    hasUndoImport().then(setCanUndo);
  }, []);

  async function doExport() {
    setBusy(true);
    setError("");
    try {
      const blob = await exportBackup();
      const name = `mycloset-${new Date().toISOString().slice(0, 10)}.mycloset`;
      const f = new File([blob], name, { type: "application/zip" });
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: "Copia de MyCloset" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(f);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      }
      await markBackedUp();
      setLast(await getLastBackupAt());
      setMsg("Copia lista. Guardala fuera del teléfono (Archivos, Drive, mail).");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("No se pudo crear la copia.");
    } finally {
      setBusy(false);
    }
  }

  async function doImport(mode: "replace" | "merge") {
    if (!file) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await importBackup(file, mode);
      setMsg(`Copia importada: ${plural(r.items)}.`);
      setCanUndo(mode === "replace");
      setFile(null);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="copia" className="copia" aria-labelledby="copia-t">
      <h2 id="copia-t" className="field-label mono">Copia</h2>
      <p className="mono copia-last">
        Última copia: <span data-testid="ultima-copia">{last ? atelierDate(last) : "nunca"}</span>
      </p>
      <p className="muted copia-text">Tu ropero vive solo en este teléfono. Una copia es un archivo con todo: prendas, fotos y perfil.</p>
      <div className="step-actions">
        <button type="button" className="btn" onClick={doExport} disabled={busy}>
          exportar copia
        </button>
      </div>

      <div className="step-actions">
        <label className="btn btn--ghost file-btn">
          importar copia
          <input
            type="file"
            aria-label="importar copia"
            className="overlay-input"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setMsg("");
              setError("");
              e.target.value = ""; // permite volver a elegir el mismo archivo
            }}
          />
        </label>
      </div>
      {file && (
        <div className="copia-choice">
          <p className="mono">{file.name}</p>
          <div className="chips">
            <button type="button" className="btn" disabled={busy} onClick={() => doImport("replace")}>reemplazar mi ropero</button>
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => doImport("merge")}>sumar a mi ropero</button>
          </div>
          <p className="help mono muted">Reemplazar guarda antes una copia de lo actual, por si te arrepentís.</p>
        </div>
      )}
      <p className="help mono" role="status">{msg}</p>
      {error && <p className="alert" role="alert">{error}</p>}
      {canUndo && (
        <button
          type="button"
          className="btn btn--ghost"
          disabled={busy}
          onClick={async () => {
            await undoImport();
            setCanUndo(false);
            setMsg("Volviste al ropero anterior a la importación.");
            onChange();
          }}
        >
          deshacer importación
        </button>
      )}
    </section>
  );
}
