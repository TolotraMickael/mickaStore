import { useCallback, useState } from "react";

export type VerifyPubgState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; nickname: string }
  | { status: "not_found"; error: string }
  | { status: "fallback"; error: string };

const PUBG_VERIFY_URL =
  (typeof process !== "undefined"
    ? (process.env as Record<string, string | undefined>).EXPO_PUBLIC_PUBG_VERIFY_URL?.trim()
    : undefined) || "/api/verify-pubg";

export function useVerifyPubg() {
  const [state, setState] = useState<VerifyPubgState>({ status: "idle" });

  const verify = useCallback(async (uid: string) => {
    const trimmed = uid.trim();
    if (!trimmed) {
      setState({ status: "not_found", error: "ID joueur requis." });
      return;
    }
    if (!/^[0-9A-Za-z_-]{6,32}$/.test(trimmed)) {
      setState({ status: "not_found", error: "ID joueur invalide." });
      return;
    }

    setState({ status: "loading" });
    try {
      const res = await fetch(`${PUBG_VERIFY_URL}?uid=${encodeURIComponent(trimmed)}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const data = (await res.json().catch(() => null)) as
        | { valid?: boolean; nickname?: string; error?: string; fallback?: boolean }
        | null;

      if (res.status === 200 && data?.valid && typeof data.nickname === "string" && data.nickname.trim()) {
        setState({ status: "success", nickname: data.nickname.trim() });
        return;
      }

      if (res.status === 404 || data?.valid === false) {
        setState({
          status: "not_found",
          error: (typeof data?.error === "string" && data.error) || "ID introuvable",
        });
        return;
      }

      setState({
        status: "fallback",
        error:
          (typeof data?.error === "string" && data.error) ||
          "Vérification indisponible, vérifiez votre ID manuellement.",
      });
    } catch {
      setState({
        status: "fallback",
        error: "Vérification indisponible, vérifiez votre ID manuellement.",
      });
    }
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, verify, reset };
}
