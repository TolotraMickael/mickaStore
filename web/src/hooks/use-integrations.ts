import { useEffect } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";

declare global {
  interface Window {
    $crisp?: unknown[];
    crisp?: { push: (command: unknown[]) => void };
    umami?: { track: (event: string, data?: Record<string, unknown>) => void };
  }
}

function loadCrisp() {
  const websiteId = import.meta.env.VITE_CRISP_WEBSITE_ID;
  if (!websiteId || window.$crisp) return;
  window.$crisp = [];
  window.crisp = { push: (command: unknown[]) => window.$crisp?.push(command) };
  window.$crisp.push(["config", "color:theme", [getComputedStyle(document.documentElement).getPropertyValue("--brand-rose").trim() || "#E1306C"]]);
  const script = document.createElement("script");
  script.src = "https://client.crisp.chat/l.js";
  script.async = true;
  script.dataset.websiteId = websiteId;
  document.head.appendChild(script);
}

function loadUmami() {
  const src = import.meta.env.VITE_UMAMI_SCRIPT_URL;
  const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID;
  if (!src || !websiteId || document.querySelector("script[data-umami]")) {
    return;
  }
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.defer = true;
  script.dataset.websiteId = websiteId;
  script.dataset.umami = "true";
  document.head.appendChild(script);
}

/** Charge les intégrations optionnelles (support et analytics). */
export function useIntegrations() {
  useEffect(() => {
    loadCrisp();
    loadUmami();
    if (!isFirebaseConfigured) {
      console.info(
        "[MickaStore] Mode démo : Firebase n'est pas configuré (web/.env.local).",
      );
    }
  }, []);
}
