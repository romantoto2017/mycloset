"use client";
import { useEffect, useState } from "react";
import { isIOS, isStandalone } from "@/app/lib/storage";

const KEY = "mc.installHint.dismissed";

export default function InstallHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(isIOS() && !isStandalone() && localStorage.getItem(KEY) !== "1");
  }, []);
  if (!show) return null;
  return (
    <aside className="install-hint tag mono" role="note">
      <p>
        Agregá MyCloset a tu pantalla de inicio: <strong>Compartir → Agregar a inicio</strong>. Si no, Safari puede
        borrar tu ropero.
      </p>
      <button
        className="btn btn--ghost"
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setShow(false);
        }}
      >
        entendido
      </button>
    </aside>
  );
}
