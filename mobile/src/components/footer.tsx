import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import {
  ADMIN_SMS_PHONE,
  SITE_URL,
  SUPPORT_EMAIL,
  whatsappLink,
} from "@/lib/constants";
import { useTheme } from "@/lib/theme";

/**
 * Pied de page aligné sur `web/src/components/layout/site-footer.tsx` :
 * mêmes rubriques, mêmes liens, adaptés en deux colonnes pour le mobile.
 */
export function SiteFooter() {
  const { colors } = useTheme();
  const year = new Date().getFullYear();

  const openWeb = (path: string) => {
    void Linking.openURL(`${SITE_URL}${path}`);
  };

  return (
    <View
      style={[
        styles.footer,
        { borderTopColor: colors.border, backgroundColor: colors.surfaceAlt },
      ]}
    >
      <View style={styles.brandRow}>
        <LinearGradient
          colors={["#833AB4", "#E1306C", "#F77737"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.brandMark}
        >
          <Ionicons name="flash" size={15} color="#FFFFFF" />
        </LinearGradient>
        <Text style={[styles.brandText, { color: colors.text }]}>
          Micka<Text style={{ color: colors.rose }}>Store</Text>
        </Text>
      </View>

      <Text style={[styles.tagline, { color: colors.muted }]}>
        La boutique malgache pour recharger vos jeux préférés, en toute
        simplicité.
      </Text>
      <View style={styles.hoursRow}>
        <Ionicons name="time-outline" size={13} color={colors.muted} />
        <Text style={[styles.hours, { color: colors.muted }]}>
          Ouvert tous les jours de 08h à 22h.
        </Text>
      </View>

      <View style={styles.columns}>
        <FooterColumn title="Boutique">
          <FooterLink label="Recharges par ID" onPress={() => router.push("/")} />
          <FooterLink
            label="Cartes cadeaux"
            onPress={() =>
              router.push({ pathname: "/", params: { tab: "giftcards" } })
            }
          />
          <FooterLink label="Commandes" onPress={() => router.push("/orders")} />
          <FooterLink
            label="Suivre ma commande"
            onPress={() => router.push("/tracking")}
          />
        </FooterColumn>

        <FooterColumn title="MickaStore">
          <FooterLink label="À propos" onPress={() => router.push("/a-propos")} />
          <FooterLink
            label="Application Android"
            onPress={() => openWeb("/application")}
          />
          <FooterLink
            label="Conditions d'utilisation"
            onPress={() => openWeb("/mentions-legales")}
          />
          <FooterLink
            label="Confidentialité"
            onPress={() => openWeb("/confidentialite")}
          />
        </FooterColumn>
      </View>

      <View style={styles.columns}>
        <FooterColumn title="Aide">
          <FooterLink
            label="WhatsApp"
            icon="logo-whatsapp"
            onPress={() => {
              void Linking.openURL(whatsappLink("Bonjour MickaStore"));
            }}
          />
          <FooterLink
            label={SUPPORT_EMAIL}
            icon="mail-outline"
            onPress={() => {
              void Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
            }}
          />
        </FooterColumn>
        <FooterColumn title="Support">
          <FooterLink
            label={ADMIN_SMS_PHONE}
            icon="call-outline"
            onPress={() => {
              void Linking.openURL(`tel:${ADMIN_SMS_PHONE.replace(/\s/g, "")}`);
            }}
          />
          <FooterLink
            label="Administration"
            icon="lock-closed-outline"
            onPress={() => openWeb("/admin")}
          />
        </FooterColumn>
      </View>

      <View style={[styles.bottom, { borderTopColor: colors.border }]}>
        <Text style={[styles.legal, { color: colors.muted }]}>
          © {year} MickaStore. Tous droits réservés.
        </Text>
      </View>
    </View>
  );
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.column}>
      <Text style={[styles.columnTitle, { color: colors.muted }]}>
        {title.toUpperCase()}
      </Text>
      <View style={styles.columnLinks}>{children}</View>
    </View>
  );
}

function FooterLink({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}
    >
      {icon ? <Ionicons name={icon} size={13} color={colors.muted} /> : null}
      <Text numberOfLines={1} style={[styles.linkText, { color: colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 26,
    paddingBottom: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  tagline: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    maxWidth: 300,
  },
  hoursRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  hours: {
    fontSize: 12,
  },
  columns: {
    flexDirection: "row",
    gap: 16,
    marginTop: 20,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  columnTitle: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  columnLinks: {
    marginTop: 9,
    gap: 8,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linkText: {
    fontSize: 12,
    fontWeight: "500",
  },
  bottom: {
    marginTop: 22,
    paddingTop: 14,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legal: {
    fontSize: 10,
    textAlign: "center",
  },
});
