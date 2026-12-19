import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  signInWithEmailAndPassword,
  verifyPasswordResetCode,
} from "firebase/auth";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { usePageMeta } from "@/hooks/use-page-meta";
import { firebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

type Mode = "resetPassword" | "verifyEmail" | "verifyAndChangeEmail" | "recoverEmail";

type ViewState =
  | { status: "loading" }
  | { status: "ready-reset"; email: string }
  | { status: "success"; title: string; message: string; action?: "login" | "home" }
  | { status: "error"; title: string; message: string };

function friendlyAuthError(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: string }).code) : "";
  switch (code) {
    case "auth/expired-action-code":
      return "Ce lien a expiré. Demandez un nouveau lien depuis l'application.";
    case "auth/invalid-action-code":
      return "Ce lien est invalide ou a déjà été utilisé.";
    case "auth/user-disabled":
      return "Ce compte a été désactivé.";
    case "auth/user-not-found":
      return "Aucun compte ne correspond à ce lien.";
    case "auth/weak-password":
      return "Le mot de passe est trop faible (6 caractères minimum).";
    case "auth/network-request-failed":
      return "Connexion réseau impossible. Réessayez.";
    default:
      return "Une erreur est survenue. Réessayez ou demandez un nouveau lien.";
  }
}

function modeLabel(mode: string | null): string {
  switch (mode) {
    case "resetPassword":
      return "Réinitialisation du mot de passe";
    case "verifyEmail":
      return "Confirmation de l'adresse e-mail";
    case "verifyAndChangeEmail":
      return "Confirmation du changement d'e-mail";
    case "recoverEmail":
      return "Récupération de l'adresse e-mail";
    default:
      return "Action de compte";
  }
}

export default function AuthActionPage() {
  const [params] = useSearchParams();
  const mode = params.get("mode") as Mode | null;
  const oobCode = params.get("oobCode");
  const continueUrl = params.get("continueUrl");

  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  usePageMeta({
    title: modeLabel(mode),
    description: "Gérez la confirmation de votre compte MickaStore.",
    canonicalPath: "/auth/action",
    noindex: true,
  });

  const title = useMemo(() => modeLabel(mode), [mode]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isFirebaseConfigured || !firebaseAuth) {
        setState({
          status: "error",
          title: "Configuration manquante",
          message:
            "Firebase n'est pas configuré sur ce site. Contactez le support MickaStore.",
        });
        return;
      }
      if (!mode || !oobCode) {
        setState({
          status: "error",
          title: "Lien incomplet",
          message:
            "Ce lien d'action est incomplet. Ouvrez le lien reçu par e-mail en entier.",
        });
        return;
      }

      try {
        if (mode === "resetPassword") {
          const email = await verifyPasswordResetCode(firebaseAuth, oobCode);
          if (!cancelled) setState({ status: "ready-reset", email });
          return;
        }

        if (mode === "verifyEmail" || mode === "verifyAndChangeEmail") {
          await applyActionCode(firebaseAuth, oobCode);
          if (!cancelled) {
            setState({
              status: "success",
              title: "Adresse e-mail confirmée",
              message:
                "Votre adresse e-mail a été confirmée. Vous pouvez vous connecter à MickaStore.",
              action: "login",
            });
          }
          return;
        }

        if (mode === "recoverEmail") {
          const info = await checkActionCode(firebaseAuth, oobCode);
          const restoredEmail = info.data.email ?? null;
          await applyActionCode(firebaseAuth, oobCode);
          if (!cancelled) {
            setState({
              status: "success",
              title: "Adresse e-mail récupérée",
              message: restoredEmail
                ? `Votre adresse e-mail a été rétablie (${restoredEmail}). Si vous n'êtes pas à l'origine de ce changement, réinitialisez votre mot de passe.`
                : "Votre adresse e-mail a été rétablie. Si vous n'êtes pas à l'origine de ce changement, réinitialisez votre mot de passe.",
              action: "login",
            });
          }
          return;
        }

        setState({
          status: "error",
          title: "Action non prise en charge",
          message: "Ce type de lien n'est pas pris en charge par cette page.",
        });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            title: "Lien invalide",
            message: friendlyAuthError(error),
          });
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [mode, oobCode]);

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!firebaseAuth || !oobCode) return;
    if (password.length < 6) {
      setFormError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirm) {
      setFormError("Les mots de passe ne correspondent pas.");
      return;
    }
    setSubmitting(true);
    try {
      const email = state.status === "ready-reset" ? state.email : "";
      await confirmPasswordReset(firebaseAuth, oobCode, password);
      let signedIn = false;
      if (email) {
        try {
          await signInWithEmailAndPassword(firebaseAuth, email, password);
          signedIn = true;
        } catch {
          // Le mot de passe est bien changé; la connexion auto a échoué.
        }
      }
      setState({
        status: "success",
        title: "Mot de passe modifié",
        message: signedIn
          ? "Votre mot de passe a été réinitialisé et vous êtes maintenant connecté."
          : "Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.",
        action: "login",
      });
    } catch (error) {
      setFormError(friendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-white">
            {mode === "resetPassword" ? (
              <KeyRound className="size-6" />
            ) : state.status === "error" ? (
              <ShieldAlert className="size-6" />
            ) : (
              <MailCheck className="size-6" />
            )}
          </div>
          <CardTitle className="text-xl">{state.status === "success" || state.status === "error" ? state.title : title}</CardTitle>
          <CardDescription>
            {state.status === "ready-reset"
              ? `Choisissez un nouveau mot de passe pour ${state.email}.`
              : state.status === "loading"
                ? "Vérification du lien en cours..."
                : "Gestion sécurisée de votre compte MickaStore."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.status === "loading" ? (
            <div className="flex flex-col items-center gap-3 py-6 text-sm text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-instagram-rose" />
              <p>Veuillez patienter...</p>
            </div>
          ) : null}

          {state.status === "ready-reset" ? (
            <form onSubmit={submitReset} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium">
                  Nouveau mot de passe
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Au moins 6 caractères"
                  required
                  minLength={6}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirm" className="text-sm font-medium">
                  Confirmer le mot de passe
                </label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Répétez le mot de passe"
                  required
                  minLength={6}
                />
              </div>

              {formError ? (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>{formError}</p>
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                Enregistrer le nouveau mot de passe
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                ou
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button asChild variant="outline" className="w-full">
                <a href={`mickastore://auth/action?mode=${encodeURIComponent(mode ?? "")}&oobCode=${encodeURIComponent(oobCode ?? "")}`}>
                  Ouvrir dans l'application MickaStore
                </a>
              </Button>
              <p className="text-center text-[11px] text-muted-foreground">
                Sur mobile, ouvrez l'application pour réinitialiser et vous reconnecter automatiquement.
              </p>
            </form>
          ) : null}

          {state.status === "success" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
                <p>{state.message}</p>
              </div>
              <div className="flex flex-col gap-2">
                <Button asChild className="w-full">
                  <Link to="/">Aller à l'accueil</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <a href={`mickastore://auth/action?mode=${encodeURIComponent(mode ?? "")}&oobCode=${encodeURIComponent(oobCode ?? "")}`}>
                    Ouvrir l'application MickaStore
                  </a>
                </Button>
                {continueUrl ? (
                  <Button asChild variant="ghost" className="w-full">
                    <a href={continueUrl}>Continuer</a>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {state.status === "error" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="mt-0.5 size-5 shrink-0" />
                <p>{state.message}</p>
              </div>
              <div className="flex flex-col gap-2">
                <Button asChild className="w-full">
                  <Link to="/">Retour à l'accueil</Link>
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Besoin d'aide ? Contactez le support MickaStore.
                </p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
