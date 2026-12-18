"use client";
import { useEffect } from "react";
import { requestPersistence } from "@/app/lib/storage";

export default function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    requestPersistence().catch(() => {});
  }, []);
  return null;
}
