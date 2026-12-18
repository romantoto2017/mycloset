"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Onboarding from "./onboarding/Onboarding";
import { useProfile, STORAGE_ERROR } from "./lib/useProfile";

export default function Home() {
  const state = useProfile();
  const router = useRouter();
  useEffect(() => {
    if (state.status === "ready") router.replace("/ropero/");
  }, [state.status, router]);

  if (state.status === "none") return <Onboarding />;
  if (state.status === "error")
    return (
      <main className="sheet">
        <p className="alert" role="alert">{STORAGE_ERROR}</p>
      </main>
    );
  return <main className="sheet" aria-busy="true" />;
}
