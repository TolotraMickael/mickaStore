import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "@/components/modal";
import { useDialogStore } from "@/lib/dialog";
import { useTheme, type Palette } from "@/lib/theme";
import { checkForUpdate, currentVersion, openUpdate, type UpdateManifest } from "@/lib/update";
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
  const [updateManifest, setUpdateManifest] = useState<UpdateManifest | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const dialog = useDialogStore();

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
      if (cancelled || !manifest) return;
      setUpdateManifest(manifest);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdate = () => {
    if (!updateManifest) return;
    void openUpdate(updateManifest).catch(() =>
      useDialogStore.getState().show({
        title: "Téléchargement impossible",
        description: "Réessayez plus tard.",
        confirmLabel: "OK",
        cancelLabel: "Fermer",
        onConfirm: undefined,
      }),
    );
  };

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
        {updateManifest ? (
          <SafeAreaView edges={["top"]} style={[styles.updateBar, { backgroundColor: colors.rose }]}>
            <View style={styles.updateTextWrap}>
              <Text style={styles.updateTitle}>Mise à jour disponible</Text>
              <Text style={styles.updateDesc} numberOfLines={2}>
                MickaStore {updateManifest.versionName} (installée {currentVersion.name})
              </Text>
            </View>
            <View style={styles.updateActions}>
              <Pressable onPress={() => setUpdateManifest(null)} style={styles.updateBtnGhost}>
                <Text style={styles.updateBtnGhostText}>Plus tard</Text>
              </Pressable>
              <Pressable onPress={handleUpdate} style={styles.updateBtn}>
                <Text style={styles.updateBtnText}>Télécharger</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        ) : null}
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

const styles = StyleSheet.create({
  updateBar: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  updateTextWrap: { flex: 1 },
  updateTitle: { color: "#fff", fontWeight: "800", fontSize: 13 },
  updateDesc: { color: "rgba(255,255,255,0.9)", fontSize: 11, marginTop: 2 },
  updateActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  updateBtnGhost: { paddingHorizontal: 8, paddingVertical: 6 },
  updateBtnGhostText: { color: "#fff", fontWeight: "600", fontSize: 12 },
  updateBtn: { backgroundColor: "#fff", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  updateBtnText: { color: "#E1306C", fontWeight: "800", fontSize: 12 },
});
