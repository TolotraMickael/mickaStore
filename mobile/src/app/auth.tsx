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
} from "react-native";
import { BrandMark } from "@/components/brand";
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
          <BrandMark size={72} />
          <Text style={[styles.brandName, { color: colors.text }]}>
            Micka<Text style={{ color: colors.rose }}>Store</Text>
          </Text>
          <Text style={[styles.brandTag, { color: colors.muted }]}>
            Recharge rapide & sécurisée
          </Text>
        </View>

        {mode !== "login" ? (
          <Text style={[styles.title, { color: colors.text }]}>
            {mode === "register" ? "Créer un compte" : "Mot de passe oublié"}
          </Text>
        ) : null}

        <Card style={[styles.card, { gap: 22, }]}>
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
            {mode !== "reset" && mode !== "register" ? (
              <Pressable onPress={() => setMode("reset")} style={{width:"stretch", alignItems:"flex-end"}}>
                <Text style={[styles.link, { color: colors.muted }]}>Mot de passe oublié ?</Text>
              </Pressable>
            ) : null}

            {mode !== "reset" ? (
              <Text style={{borderColor: colors.border, borderWidth: 1, position: "relative"}}>
                <Text style={{width: "100%", display: "flex", justifyContent: "center", alignItems: "center"}}>
                  <span style={{color: colors.muted, paddingRight: 8, paddingLeft: 8, position: "absolute", bottom: -6, backgroundColor: colors.bg}}>ou</span>
                </Text>
              </Text>
            ) : null}

            {mode !== "reset" ? (
              <Pressable onPress={() => ("")} style={{width:"stretch", alignItems:"center", flexDirection: "row", justifyContent: "center", borderColor: colors.border, borderWidth: 1, padding: 12, borderRadius: 8, backgroundColor: colors.surfaceAlt}}>
                <Text style={[{ color: colors.text, marginLeft: 4 }]}>Continuer avec Google</Text>
              </Pressable>
            ) : null}


            {mode !== "login" ? (
              <Text style={[styles.link, { color: colors.muted }]}>
                Avez vous déjà un compte? 
                <Pressable onPress={() => setMode("login")}>
                  <Text style={[styles.link, { color: colors.rose, marginLeft: 4 }]}>Se connecter</Text>
                </Pressable>
              </Text>
            ) : null}
            {mode !== "register" && mode !== "reset" ? (
              <Text style={[styles.link, { color: colors.muted }]}>
                Pas encore de compte? 
                <Pressable onPress={() => setMode("register")}>
                  <Text style={[styles.link, { color: colors.rose, marginLeft: 4 }]}>Créer un compte</Text>
                </Pressable>
              </Text>
            ) : null}
          </View>
        </Card>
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
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    gap: 18,
    height: "100%", 
  },
  card: {
    width: "stretch",
    padding: 0, 
    backgroundColor: "transparent",
    borderWidth: 0
  },
  brandWrap: {
    alignItems: "center",
    marginBottom: 8,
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
  title: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  links: {
    flexDirection: "column",
    flexWrap: "wrap",
    gap: 18,
  },
  link: {
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
  },
  separatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 2,
  },
  separatorLine: {
    flex: 1,
    height: 1,
  },
  separatorText: {
    fontSize: 12,
    fontWeight: "500",
    paddingHorizontal: 4,
  },
  googleButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
