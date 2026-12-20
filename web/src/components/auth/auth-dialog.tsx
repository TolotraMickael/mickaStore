import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
      />
    </svg>
  );
}

function authErrorMessage(error: unknown, fallback: string): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  switch (code) {
    case "auth/configuration-not-found":
      return "Firebase Auth n'est pas encore activé. Dans la console Firebase : Authentication → Commencer, puis activez E-mail/Mot de passe.";
    case "auth/operation-not-allowed":
      return "Ce mode de connexion est désactivé. Activez-le dans Authentication → Sign-in method.";
    case "auth/email-already-in-use":
      return "Un compte existe déjà avec cet e-mail.";
    case "auth/weak-password":
      return "Le mot de passe doit contenir au moins 6 caractères.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail ou mot de passe incorrect.";
    case "auth/invalid-email":
    case "auth/missing-email":
      return "Indiquez une adresse e-mail valide.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Réessayez dans quelques minutes.";
    case "auth/popup-closed-by-user":
      return "Fenêtre Google fermée avant la fin de la connexion.";
    default:
      return fallback;
  }
}

export function AuthDialog() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.authDialogOpen);
  const mode = useUiStore((state) => state.authMode);
  const setMode = useUiStore((state) => state.setAuthMode);
  const close = useUiStore((state) => state.closeAuth);

  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const resetPassword = useAuthStore((state) => state.resetPassword);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState(false);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setResetMode(false);
  }, [mode, open]);

  const run = async (action: () => Promise<void>, success?: string) => {
    if (!isFirebaseConfigured) {
      setError(
        "Mode démo : Firebase Auth n'est pas configuré. Ajoutez vos clés dans web/.env.local.",
      );
      return;
    }
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      if (success) {
        setNotice(success);
      } else {
        close();
      }
    } catch (caught) {
      setError(authErrorMessage(caught, t("auth.errorGeneric")));
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? null : close())}>
      <DialogContent>
        <DialogTitle>{resetMode ? "Mot de passe oublié" : t("auth.loginTitle")}</DialogTitle>
        <DialogDescription className="mt-1">
          {resetMode
            ? "Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation."
            : t("home.heroSubtitle")}
        </DialogDescription>

        {resetMode ? (
          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () => resetPassword(email.trim()),
                "E-mail de réinitialisation envoyé. Vérifiez votre boîte mail.",
              );
            }}
          >
            <label className="block text-sm font-medium">
              {t("auth.email")}
              <Input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1"
                placeholder="vous@exemple.com"
              />
            </label>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              Envoyer le lien
            </Button>
            <button
              type="button"
              className="w-full text-center text-sm font-medium text-muted-foreground hover:text-foreground"
              onClick={() => {
                setResetMode(false);
                setError(null);
                setNotice(null);
              }}
            >
              Retour à la connexion
            </button>
          </form>
        ) : (
        <Tabs
          value={mode}
          onValueChange={(value) => setMode(value === "register" ? "register" : "login")}
          className="mt-5"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">{t("auth.loginTitle")}</TabsTrigger>
            <TabsTrigger value="register">
              {t("auth.registerTitle")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void run(() => signIn(email.trim(), password));
              }}
            >
              <label className="block text-sm font-medium">
                {t("auth.email")}
                <Input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm font-medium">
                {t("auth.password")}
                <Input
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-xs font-medium text-muted-foreground hover:underline"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setResetMode(true);
                  }}
                >
                  {t("auth.forgot")}
                </button>
              </div>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                {t("auth.submitLogin")}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register">
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void run(
                  () =>
                    signUp(name.trim(), email.trim(), phone.trim(), password),
                  "Compte créé. Vérifiez votre e-mail pour l'activer.",
                );
              }}
            >
              <label className="block text-sm font-medium">
                {t("auth.name")}
                <Input
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm font-medium">
                {t("auth.email")}
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm font-medium">
                {t("auth.phone")}
                <Input
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="03x xx xxx xx"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-sm font-medium">
                {t("auth.password")}
                <Input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1"
                />
              </label>
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                {t("auth.submitRegister")}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
        )}

        {!resetMode ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              ou
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={pending}
              onClick={() => void run(() => signInWithGoogle())}
            >
              <GoogleIcon />
              {t("auth.google")}
            </Button>
          </div>
        ) : null}

        {!isFirebaseConfigured ? (
          <p className="mt-4 rounded-md bg-instagram-yellow/10 p-3 text-xs text-instagram-yellow">
            {t("common.demoMode")} — Firebase n'est pas configuré
            (web/.env.local).
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 rounded-md bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="mt-3 rounded-md bg-instagram-green/10 p-3 text-xs font-medium text-instagram-green">
            {notice}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
