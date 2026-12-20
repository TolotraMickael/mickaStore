import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BrandMark } from "@/components/brand";
import { palette, useTheme, useThemeStore } from "@/lib/theme";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";

/** Logo + nom, identiques à l'en-tête du site web. */
export function BrandTitle() {
  const { colors } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "admin";
  return (
    <View style={styles.brand}>
      <BrandMark size={32} />
      <View>
        <Text style={[styles.brandText, { color: colors.text }]}>
          Micka<Text style={{ color: colors.rose }}>Store</Text>
        </Text>
        {isAdmin ? (
          <View style={styles.adminStatus}>
            <View style={[styles.adminDot, { backgroundColor: colors.green }]} />
            <Text style={[styles.adminText, { color: colors.green }]}>Admin actif</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Panier + thème + compte, comme les actions de l'en-tête web. */
export function HeaderActions() {
  const { colors, dark } = useTheme();
  const setMode = useThemeStore((state) => state.setMode);
  const count = useCartStore((state) => state.count());
  const profile = useAuthStore((state) => state.profile);

  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Panier"
        onPress={() => router.push("/cart")}
        hitSlop={6}
        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Ionicons name="bag-outline" size={22} color={colors.text} />
        {count > 0 ? (
          <View style={[styles.badge, { backgroundColor: colors.rose }]}>
            <Text style={styles.badgeText}>{count > 9 ? "9+" : count}</Text>
          </View>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dark ? "Passer en mode clair" : "Passer en mode sombre"}
        onPress={() => setMode(dark ? "light" : "dark")}
        hitSlop={6}
        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Ionicons
          name={dark ? "sunny-outline" : "moon-outline"}
          size={21}
          color={colors.text}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={profile ? "Mon compte" : "Se connecter"}
        onPress={() => router.push(profile ? "/account" : "/auth")}
        hitSlop={6}
        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
      >
        {profile ? (
          <View style={[styles.avatar, { backgroundColor: colors.rose }]}>
            <Text style={[styles.avatarText, { color: colors.onRose }]}>
              {(profile.displayName?.trim().charAt(0) || profile.email?.trim().charAt(0) || "M").toUpperCase()}
            </Text>
          </View>
        ) : (
          <Ionicons name="person-circle-outline" size={23} color={colors.text} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandText: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  adminStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 1,
  },
  adminDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  adminText: {
    fontSize: 10,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginRight: 8,

  },
  action: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    right: 1,
    top: 1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: palette.brand.onSolid,
    fontSize: 9,
    fontWeight: "800",
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 12,
    fontWeight: "800",
  },
});
