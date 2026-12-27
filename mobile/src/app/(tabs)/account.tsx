import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Badge, Button, Card, InfoBanner, Row, SectionTitle } from "@/components/ui";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { whatsappLinkFor } from "@/lib/store-settings-api";
import { useDialogStore } from "@/lib/dialog";
import { formatAr } from "@/lib/format";
import { useTheme, useThemeStore } from "@/lib/theme";
import { currentVersion } from "@/lib/update";
import { useAuthStore } from "@/store/auth";
import { useStoreSettingsStore } from "@/store/settings";
import { useUpdateStore } from "@/store/update";

const MODES = [
  { id: "auto", label: "Auto", icon: "contrast" },
  { id: "light", label: "Clair", icon: "sunny" },
  { id: "dark", label: "Sombre", icon: "moon" },
] as const;

export default function AccountScreen() {
  const { colors } = useTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const showDialog = useDialogStore((state) => state.show);
  const updateManifest = useUpdateStore((state) => state.manifest);
  const checkingUpdate = useUpdateStore((state) => state.checking);
  const checkedUpdate = useUpdateStore((state) => state.checked);
  const checkUpdate = useUpdateStore((state) => state.check);
  const settings = useStoreSettingsStore((state) => state.settings);
  const openUpdateAction = useUpdateStore((state) => state.open);
  const [busy, setBusy] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);

  const isAuthenticated = status === "authenticated" || status === "demo";

  const onLogout = () => {
    showDialog({
      title: "Se déconnecter",
      description: "Voulez-vous vraiment vous déconnecter de MickaStore ?",
      confirmLabel: "Déconnecter",
      cancelLabel: "Annuler",
      destructive: true,
      onConfirm: async () => {
        setBusy(true);
        try {
          await logout();
          router.replace("/auth");
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const onUpdate = async () => {
    setUpdateBusy(true);
    try {
      await openUpdateAction();
    } catch {
      showDialog({
        title: "Mise à jour impossible",
        description: "Impossible d'ouvrir le lien de téléchargement. Réessayez plus tard.",
        confirmLabel: "OK",
        cancelLabel: "Fermer",
      });
    } finally {
      setUpdateBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
    >
      <Card style={{ gap: 4 }}>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.muted }]}>
            <Text style={[styles.avatarText, { color: colors.onRose }]}>
              {(profile?.displayName?.trim().charAt(0) || profile?.email?.trim().charAt(0) || 
                <Ionicons
                  name="person"
                  size={36}
                  color={colors.text}
                />
              )}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>
              {profile?.displayName || "Utilisateur"}
            </Text>
            <Text style={[styles.email, { color: colors.muted }]}>
              {profile?.email ?? "Non connecté"}
            </Text>
            {profile?.role === "admin" ? (
              <Badge label="Administrateur" tone="success" style={{ marginTop: 6 }} />
            ) : null}
          </View>
        </View>

        {isAuthenticated ? (
          <>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Row label="Solde" value={formatAr(profile?.balanceAr ?? 0)} strong />
            <Row
              label="Téléphone"
              value={profile?.phone || "Non renseigné"}
            />
            <Row
              label="E-mail vérifié"
              value={profile?.emailVerified ? "Oui" : "Non"}
              color={profile?.emailVerified ? colors.green : colors.yellow}
            />
          </>
        ) : (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Button label="Se connecter" onPress={() => router.push("/auth")} />
          </View>
        )}
      </Card>

      <Card style={{ gap: 4 }}>
        <SectionTitle title="Apparence" />
        <View style={styles.modes}>
          {MODES.map((item) => {
            const active = mode === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setMode(item.id)}
                style={[
                  styles.mode,
                  {
                    borderColor: active ? colors.rose : colors.border,
                    backgroundColor: active ? colors.roseSoft : colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={active ? colors.rose : colors.muted}
                />
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? colors.rose : colors.text },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={{ gap: 2 }}>
        <SectionTitle title="Aide & informations" />
        <MenuRow
          icon="search"
          label="Suivre une commande"
          onPress={() => router.push("/tracking")}
        />
        <MenuRow
          icon="logo-whatsapp"
          label="Support WhatsApp"
          onPress={() =>
            void Linking.openURL(
              whatsappLinkFor("Bonjour MickaStore, j'ai besoin d'aide.", settings),
            )
          }
        />
        <MenuRow
          icon="mail"
          label={SUPPORT_EMAIL}
          onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
        />
        <MenuRow
          icon="information-circle"
          label="À propos de MickaStore"
          onPress={() => router.push("/a-propos")}
        />
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle
          title="Application"
          action={
            updateManifest ? (
              <Badge label="Mise à jour dispo" tone="warning" />
            ) : checkedUpdate ? (
              <Badge label="À jour" tone="success" />
            ) : undefined
          }
        />
        <Row label="Version installée" value={`${currentVersion.name} (${currentVersion.code})`} />
        {updateManifest ? (
          <>
            <InfoBanner
              tone="warning"
              text={`Nouvelle version disponible : ${updateManifest.versionName} (${updateManifest.versionCode}).${updateManifest.notes ? `\n${updateManifest.notes}` : ""}`}
            />
            <Button
              label={`Mettre à jour vers ${updateManifest.versionName}`}
              icon="download-outline"
              loading={updateBusy}
              onPress={() => void onUpdate()}
            />
          </>
        ) : (
          <>
            <Text style={[styles.versionHint, { color: colors.muted }]}>
              {checkedUpdate
                ? "Vous utilisez la dernière version disponible."
                : "Vérifiez si une nouvelle version est disponible."}
            </Text>
            <Button
              label={checkedUpdate ? "Revérifier" : "Vérifier les mises à jour"}
              variant="outline"
              icon="refresh-outline"
              loading={checkingUpdate}
              onPress={() => void checkUpdate({ force: true })}
            />
          </>
        )}
      </Card>

      {isAuthenticated && profile?.role === "admin" ? (
        <Card style={{ gap: 12 }}>
          <SectionTitle title="Administration" />
          <Text style={[styles.versionHint, { color: colors.muted }]}>
            Gérez les commandes et le catalogue depuis l&apos;espace admin web.
          </Text>
          <Button
            label="Ouvrir l'administration web"
            variant="outline"
            icon="shield-checkmark-outline"
            onPress={() => void Linking.openURL("https://micka-store.vercel.app/admin")}
          />
        </Card>
      ) : null}

      {isAuthenticated ? (
        <Button
          label="Se déconnecter"
          variant="outline"
          icon="log-out-outline"
          loading={busy}
          onPress={onLogout}
        />
      ) : null}
    </ScrollView>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menu,
        { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.rose} />
      <Text style={[styles.menuLabel, { color: colors.text }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 120,
    gap: 16,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 22,
    fontWeight: "900",
  },
  name: {
    fontSize: 17,
    fontWeight: "800",
  },
  email: {
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
  },
  modes: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  mode: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 12,
  },
  modeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  versionHint: {
    fontSize: 13,
    lineHeight: 19,
  },
  menu: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  version: {
    textAlign: "center",
    fontSize: 11,
  },
});
