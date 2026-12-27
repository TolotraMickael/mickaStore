import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { BrandTitle, HeaderActions } from "@/components/header";
import { AppModal } from "@/components/modal";
import { useTheme } from "@/lib/theme";
import { useUpdateStore } from "@/store/update";

export default function TabLayout() {
  const { colors } = useTheme();
  const updateManifest = useUpdateStore((s) => s.manifest);
  const updateAvailable = Boolean(updateManifest);
  const openUpdate = useUpdateStore((s) => s.open);

  return (
    <>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.rose,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: "absolute",
          left: 6,
          right: 6,
          bottom: 12,
          height: 64,
          borderRadius: 22,
          // borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingTop: 6,
          paddingBottom: 6,
          marginLeft: 12,
          marginRight: 12,
          elevation: 10,
          shadowColor: colors.shadow,
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarItemStyle: { borderRadius: 14 },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleAlign: "left",
        headerTitle: () => <BrandTitle />,
        headerRight: () => <HeaderActions />,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" color={String(color)} size={size - 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Commandes",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt" color={String(color)} size={size - 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: "Portefeuille",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="wallet" color={String(color)} size={size - 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Compte",
          tabBarBadge: updateAvailable ? "" : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.rose,
            minWidth: 8,
            maxWidth: 8,
            height: 8,
            borderRadius: 4,
            marginTop: 2,
          },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" color={String(color)} size={size - 2} />
          ),
        }}
      />
    </Tabs>
    <AppModal
      visible={Boolean(updateManifest?.mandatory)}
      title="Mise à jour obligatoire"
      description={`Installez la version ${updateManifest?.versionName ?? ""} (${updateManifest?.versionCode ?? ""}) pour continuer à utiliser MickaStore.`}
      confirmLabel="Télécharger"
      cancelLabel="Fermer"
      hideCancel
      onConfirm={() => void openUpdate()}
      onCancel={() => undefined}
    />
    </>
  );
}
