import Link from "next/link";

/** Cabecera de atelier: marca y número de hoja. */
export default function Header({ sheet, right }: { sheet: string; right?: React.ReactNode }) {
  return (
    <header className="sheet-header mono">
      <Link href="/" className="sheet-mark" aria-label="MyCloset, inicio">MC</Link>
      <span className="muted">{sheet}</span>
      {right && <span className="sheet-right">{right}</span>}
    </header>
  );
}
