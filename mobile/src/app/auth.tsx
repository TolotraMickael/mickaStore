import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
} from "react-native";
import { Button, Card, Field, InfoBanner } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import { useAuthStore } from "@/store/auth";

type Mode = "login" | "register" | "reset";

export default function AuthScreen() {
  const { colors } = useTheme();
  const status = useAuthStore((state) => state.status);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const resetPassword = useAuthStore((state) => state.resetPassword);

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    }
  }, [status]);

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Indiquez votre adresse e-mail.");
      return;
    }
    if (mode !== "reset" && password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (mode === "register" && !name.trim()) {
      setError("Indiquez votre nom.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
      } else if (mode === "register") {
        await signUp(name.trim(), email.trim(), phone.trim(), password);
        setNotice(
          "Compte créé. Vérifiez votre boîte mail pour confirmer votre adresse.",
        );
      } else {
        await resetPassword(email.trim());
        setNotice("Un e-mail de réinitialisation vient d'être envoyé.");
      }
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Opération impossible.";
      setError(translateAuthError(message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.brandWrap}>
          <Image
            source={require("../../assets/images/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={[styles.brandName, { color: colors.text }]}>MickaStore</Text>
          <Text style={[styles.brandTag, { color: colors.muted }]}>
            Recharge rapide & sécurisée
          </Text>
        </View>

        <View style={styles.header}>
          {mode !== "login" ? (
            <Text style={[styles.title, { color: colors.text }]}>
              {mode === "register" ? "Créer un compte" : "Mot de passe oublié"}
            </Text>
          ) : null}
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {mode === "reset"
              ? "Nous vous enverrons un lien de réinitialisation."
              : "Connectez-vous pour suivre vos commandes et recharger votre portefeuille."}
          </Text>
        </View>

        <Card style={{ gap: 14 }}>
          {mode === "register" ? (
            <Field
              label="Nom complet"
              value={name}
              onChangeText={setName}
              placeholder="Ex : Rakoto Jean"
              autoComplete="name"
            />
          ) : null}
          <Field
            label="Adresse e-mail"
            value={email}
            onChangeText={setEmail}
            placeholder="vous@exemple.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {mode === "register" ? (
            <Field
              label="Téléphone (facultatif)"
              value={phone}
              onChangeText={setPhone}
              placeholder="03x xx xxx xx"
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          ) : null}
          {mode !== "reset" ? (
            <Field
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              placeholder="Au moins 6 caractères"
              secureTextEntry
              autoComplete="password"
            />
          ) : null}

          {notice ? <InfoBanner tone="success" text={notice} /> : null}
          {error ? <InfoBanner tone="danger" text={error} /> : null}

          <Button
            label={
              mode === "login"
                ? "Se connecter"
                : mode === "register"
                  ? "Créer mon compte"
                  : "Envoyer le lien"
            }
            loading={submitting}
            onPress={submit}
          />

          <View style={styles.links}>
            {mode !== "login" ? (
              <Pressable onPress={() => setMode("login")}>
                <Text style={[styles.link, { color: colors.rose }]}>J'ai déjà un compte</Text>
              </Pressable>
            ) : null}
            {mode !== "register" ? (
              <Pressable onPress={() => setMode("register")}>
                <Text style={[styles.link, { color: colors.rose }]}>Créer un compte</Text>
              </Pressable>
            ) : null}
            {mode !== "reset" ? (
              <Pressable onPress={() => setMode("reset")}>
                <Text style={[styles.link, { color: colors.muted }]}>Mot de passe oublié ?</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>

        <InfoBanner
          tone="info"
          text="La connexion Google sera disponible dans une prochaine mise à jour. Utilisez e-mail + mot de passe pour l'instant."
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function translateAuthError(message: string): string {
  if (/invalid-credential|wrong-password|user-not-found/i.test(message)) {
    return "E-mail ou mot de passe incorrect.";
  }
  if (/email-already-in-use/i.test(message)) {
    return "Un compte existe déjà avec cet e-mail.";
  }
  if (/invalid-email/i.test(message)) {
    return "Adresse e-mail invalide.";
  }
  if (/weak-password/i.test(message)) {
    return "Mot de passe trop faible (6 caractères minimum).";
  }
  if (/network/i.test(message)) {
    return "Connexion réseau instable. Réessayez.";
  }
  return message.replace(/^Firebase: /, "").replace(/\s*\(auth\/[^)]+\)\.?$/, "");
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
  brandWrap: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 4,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 12,
  },
  brandName: {
    marginTop: 10,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  brandTag: {
    marginTop: 4,
    fontSize: 13,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: "700",
  },
});
