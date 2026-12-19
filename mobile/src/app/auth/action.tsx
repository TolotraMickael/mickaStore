import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  signInWithEmailAndPassword,
  verifyPasswordResetCode,
} from "firebase/auth";
import { BrandMark } from "@/components/brand";
import { Button, Card, Field, InfoBanner } from "@/components/ui";
import { firebaseAuth } from "@/lib/firebase";
import { useTheme } from "@/lib/theme";

type Mode = "resetPassword" | "verifyEmail" | "verifyAndChangeEmail" | "recoverEmail";

type ViewState =
  | { status: "loading" }
  | { status: "ready-reset"; email: string }
  | { status: "success"; title: string; message: string; signedIn?: boolean }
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

export default function AuthActionScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ mode?: string; oobCode?: string }>();
  const mode = (params.mode ?? null) as Mode | null;
  const oobCode = typeof params.oobCode === "string" ? params.oobCode : null;

  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!firebaseAuth) {
        setState({ status: "error", title: "Configuration manquante", message: "Firebase n'est pas configuré dans cette application." });
        return;
      }
      if (!mode || !oobCode) {
        setState({ status: "error", title: "Lien incomplet", message: "Ce lien d'action est incomplet. Ouvrez le lien reçu par e-mail en entier." });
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
          if (!cancelled) setState({ status: "success", title: "Adresse e-mail confirmée", message: "Votre adresse e-mail a été confirmée. Vous pouvez vous connecter." });
          return;
        }
        if (mode === "recoverEmail") {
          const info = await checkActionCode(firebaseAuth, oobCode);
          const restoredEmail = info.data.email ?? null;
          await applyActionCode(firebaseAuth, oobCode);
          if (!cancelled) setState({ status: "success", title: "Adresse e-mail récupérée", message: restoredEmail ? `Votre adresse e-mail a été rétablie (${restoredEmail}).` : "Votre adresse e-mail a été rétablie." });
          return;
        }
        setState({ status: "error", title: "Action non prise en charge", message: "Ce type de lien n'est pas pris en charge." });
      } catch (error) {
        if (!cancelled) setState({ status: "error", title: "Lien invalide", message: friendlyAuthError(error) });
      }
    }
    void run();
    return () => { cancelled = true; };
  }, [mode, oobCode]);

  const submitReset = async () => {
    setFormError(null);
    if (!firebaseAuth || !oobCode) return;
    if (password.length < 6) { setFormError("Le mot de passe doit contenir au moins 6 caractères."); return; }
    if (password !== confirm) { setFormError("Les mots de passe ne correspondent pas."); return; }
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
          // password changed but auto-sign-in failed
        }
      }
      setState({
        status: "success",
        title: "Mot de passe modifié",
        message: signedIn
          ? "Votre mot de passe a été réinitialisé et vous êtes maintenant connecté."
          : "Votre mot de passe a été réinitialisé. Connectez-vous avec votre nouveau mot de passe.",
        signedIn,
      });
      if (signedIn) {
        setTimeout(() => router.replace("/"), 900);
      }
    } catch (error) {
      setFormError(friendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brandWrap}>
          <BrandMark size={64} />
          <Text style={[styles.brandName, { color: colors.text }]}>Micka<Text style={{ color: colors.rose }}>Store</Text></Text>
        </View>

        <Card style={{ gap: 16, padding: 18 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {state.status === "ready-reset" ? "Nouveau mot de passe" : state.status === "success" ? state.title : state.status === "error" ? state.title : "Vérification du lien..."}
          </Text>

          {state.status === "loading" ? (
            <Text style={[styles.muted, { color: colors.muted }]}>Veuillez patienter...</Text>
          ) : null}

          {state.status === "ready-reset" ? (
            <>
              <Text style={[styles.muted, { color: colors.muted }]}>Choisissez un nouveau mot de passe pour {state.email}.</Text>
              <Field label="Nouveau mot de passe" value={password} onChangeText={setPassword} placeholder="Au moins 6 caractères" secureTextEntry autoComplete="password" />
              <Field label="Confirmer le mot de passe" value={confirm} onChangeText={setConfirm} placeholder="Répétez le mot de passe" secureTextEntry autoComplete="password" />
              {formError ? <InfoBanner tone="danger" text={formError} /> : null}
              <Button label="Enregistrer et me connecter" loading={submitting} onPress={() => void submitReset()} />
            </>
          ) : null}

          {state.status === "success" ? (
            <>
              <InfoBanner tone="success" text={state.message} />
              <Button label={state.signedIn ? "Continuer" : "Se connecter"} onPress={() => router.replace(state.signedIn ? "/" : "/auth")} />
            </>
          ) : null}

          {state.status === "error" ? (
            <>
              <InfoBanner tone="danger" text={state.message} />
              <Button label="Retour" variant="outline" onPress={() => router.replace("/")} />
            </>
          ) : null}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 28, paddingBottom: 40, gap: 18 },
  brandWrap: { alignItems: "center", gap: 8, marginBottom: 6 },
  brandName: { fontSize: 28, fontWeight: "900", letterSpacing: -0.6 },
  title: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  muted: { fontSize: 13, lineHeight: 19 },
});
