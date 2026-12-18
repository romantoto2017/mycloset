"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import { saveProfile, type Mannequin, type Profile } from "@/app/lib/profile";
import { atelierDate, STORAGE_ERROR } from "@/app/lib/useProfile";
import NameStep from "./NameStep";
import MannequinStep from "./MannequinStep";
import "./onboarding.css";

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<"name" | "mannequin" | "done">("name");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  async function choose(m: Mannequin) {
    setBusy(true);
    setError(false);
    try {
      const p = await saveProfile({ name, mannequin: m });
      setProfile(p);
      setStep("done");
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => router.replace("/ropero/"), reduce ? 400 : 1900);
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <main className="sheet">
      <Header sheet={step === "name" ? "alta · hoja 1/2" : step === "mannequin" ? "alta · hoja 2/2" : "alta"} />
      {step === "name" && (
        <NameStep
          initial={name}
          onNext={(n) => {
            setName(n);
            setStep("mannequin");
          }}
        />
      )}
      {step === "mannequin" && <MannequinStep busy={busy} onBack={() => setStep("name")} onChoose={choose} />}
      {step === "done" && profile && (
        <div className="step step--done" role="status">
          <div className="tag sewn mono">
            <span>MC</span>
            <span>alta {atelierDate(profile.createdAt)}</span>
            <span>{profile.name}</span>
            <i className="sewn-line" aria-hidden="true" />
          </div>
        </div>
      )}
      {error && (
        <p className="alert" role="alert">
          {STORAGE_ERROR}
        </p>
      )}
    </main>
  );
}
