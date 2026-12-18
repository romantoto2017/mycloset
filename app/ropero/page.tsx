"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import InstallHint from "@/app/components/InstallHint";
import { useProfile } from "@/app/lib/useProfile";

export default function Ropero() {
  const state = useProfile();
  const router = useRouter();
  useEffect(() => {
    if (state.status === "none") router.replace("/");
  }, [state.status, router]);
  if (state.status !== "ready") return <main className="sheet" aria-busy="true" />;
  return (
    <main className="sheet">
      <Header sheet="ropero" right={<Link href="/perfil/">perfil</Link>} />
      <InstallHint />
      <h1 className="mono" style={{ fontWeight: 400, fontSize: 28, margin: "24px 0 0" }}>
        Ropero · vacío
      </h1>
      <p className="muted">
        {state.profile.name}, todavía no hay prendas. La captura llega en la próxima fase.
      </p>
    </main>
  );
}
