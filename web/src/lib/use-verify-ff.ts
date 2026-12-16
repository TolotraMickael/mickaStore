import { useCallback, useState } from "react";

export type VerifyFFState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; nickname: string }
  | { status: "not_found"; error: string }
  | { status: "fallback"; error: string };

const FF_VERIFY_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_FF_VERIFY_URL || "/api/verify-ff";

export function useVerifyFF() {
  const [state, setState] = useState<VerifyFFState>({ status: "idle" });

  const verify = useCallback(async (uid: string) => {
    const trimmed = uid.trim();
    if (!trimmed) {
      setState({ status: "not_found", error: "UID requis." });
      return;
    }
    if (!/^[0-9A-Za-z_-]{3,32}$/.test(trimmed)) {
      setState({ status: "not_found", error: "UID invalide." });
      return;
    }

    setState({ status: "loading" });
    try {
      const res = await fetch(`${FF_VERIFY_URL}?uid=${encodeURIComponent(trimmed)}`, {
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
          error: (typeof data?.error === "string" && data.error) || "UID introuvable",
        });
        return;
      }

      // 503 or other non-OK with fallback
      setState({
        status: "fallback",
        error:
          (typeof data?.error === "string" && data.error) ||
          "Vérification indisponible, vérifiez votre UID manuellement.",
      });
    } catch {
      setState({
        status: "fallback",
        error: "Vérification indisponible, vérifiez votre UID manuellement.",
      });
    }
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, verify, reset };
}
