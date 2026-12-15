import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useTheme, type Palette } from "@/lib/theme";
import { checkForUpdate, currentVersion, openUpdate } from "@/lib/update";
import { useAuthStore } from "@/store/auth";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function navigationTheme(colors: Palette, dark: boolean) {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.rose,
      background: colors.bg,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.rose,
    },
  };
}

export default function RootLayout() {
  const { colors, dark } = useTheme();
  const init = useAuthStore((state) => state.init);
  const status = useAuthStore((state) => state.status);
  const router = useRouter();
  const segments = useSegments();
  const prompted = useRef(false);

  useEffect(() => {
    init();
    SplashScreen.hideAsync().catch(() => undefined);
  }, [init]);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "anonymous") {
      const inAuth = segments[0] === "auth";
      if (!inAuth) router.replace("/auth");
    }
  }, [status, segments, router]);

  useEffect(() => {
    let cancelled = false;
    void checkForUpdate().then((manifest) => {
      if (cancelled || !manifest || prompted.current) return;
      prompted.current = true;
      Alert.alert(
        "Mise à jour disponible",
        `MickaStore ${manifest.versionName} est prêt (installée : ${currentVersion.name}).${
          manifest.notes ? `\n\n${manifest.notes}` : ""
        }`,
        [
          { text: "Plus tard", style: "cancel" },
          {
            text: "Télécharger",
            onPress: () => {
              void openUpdate(manifest).catch(() =>
                Alert.alert("Téléchargement impossible", "Réessayez plus tard."),
              );
            },
          },
        ],
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme(colors, dark)}>
        <StatusBar style={dark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: "700" },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="cart" options={{ title: "Panier" }} />
          <Stack.Screen name="game/[slug]" options={{ title: "Recharge" }} />
          <Stack.Screen name="checkout" options={{ title: "Paiement" }} />
          <Stack.Screen name="topup" options={{ title: "Recharger le portefeuille" }} />
          <Stack.Screen name="order/[id]" options={{ title: "Commande" }} />
          <Stack.Screen
            name="auth"
            options={{ title: "Connexion", presentation: "modal" }}
          />
          <Stack.Screen name="tracking" options={{ title: "Suivi de commande" }} />
          <Stack.Screen name="a-propos" options={{ title: "À propos" }} />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
