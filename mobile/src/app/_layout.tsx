import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppModal } from "@/components/modal";
import { useDialogStore } from "@/lib/dialog";
import { useTheme, type Palette } from "@/lib/theme";
import { useAuthStore } from "@/store/auth";
import { useStoreSettingsStore } from "@/store/settings";
import { useUpdateStore } from "@/store/update";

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
  const checkUpdate = useUpdateStore((state) => state.check);
  const initSettings = useStoreSettingsStore((state) => state.init);
  const [dialogBusy, setDialogBusy] = useState(false);
  const dialog = useDialogStore();

  useEffect(() => {
    init();
    void initSettings();
    SplashScreen.hideAsync().catch(() => undefined);
  }, [init, initSettings]);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "anonymous") {
      const inAuth = segments[0] === "auth";
      if (!inAuth) router.replace("/auth");
    }
  }, [status, segments, router]);

  useEffect(() => {
    void checkUpdate();
  }, [checkUpdate]);

  const handleDialogConfirm = async () => {
    const onConfirm = dialog.onConfirm;
    if (!onConfirm) {
      dialog.hide();
      return;
    }
    setDialogBusy(true);
    try {
      await onConfirm();
      dialog.hide();
    } finally {
      setDialogBusy(false);
    }
  };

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
            options={{ title: "Connexion", headerShown: false }}
          />
          <Stack.Screen name="auth/action" options={{ title: "Réinitialisation" }} />
          <Stack.Screen name="tracking" options={{ title: "Suivi de commande" }} />
          <Stack.Screen name="a-propos" options={{ title: "À propos" }} />
        </Stack>
        <AppModal
          visible={dialog.visible}
          title={dialog.title}
          description={dialog.description}
          confirmLabel={dialog.confirmLabel ?? "Confirmer"}
          cancelLabel={dialog.cancelLabel ?? "Annuler"}
          destructive={dialog.destructive}
          loading={dialogBusy}
          onConfirm={dialog.onConfirm ? () => void handleDialogConfirm() : undefined}
          onCancel={() => {
            if (!dialogBusy) dialog.hide();
          }}
        />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

