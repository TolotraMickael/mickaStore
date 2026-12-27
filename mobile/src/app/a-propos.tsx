import { Ionicons } from "@expo/vector-icons";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Card, InfoBanner, SectionTitle } from "@/components/ui";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { deliveryHoursLabel, whatsappLinkFor } from "@/lib/store-settings-api";
import { useTheme } from "@/lib/theme";
import { useStoreSettingsStore } from "@/store/settings";
import { currentVersion } from "@/lib/update";
import { Button } from "@/components/ui";

export default function AboutScreen() {
  const { colors } = useTheme();
  const settings = useStoreSettingsStore((state) => state.settings);

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.hero}>
        <View style={[styles.logo, { backgroundColor: colors.roseSoft }]}>
          <Text style={[styles.logoText, { color: colors.rose }]}>MS</Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]}>MickaStore</Text>
        <Text style={[styles.version, { color: colors.muted }]}>
          Version {currentVersion.name} ({currentVersion.code})
        </Text>
      </View>

      <Card style={{ gap: 8 }}>
        <SectionTitle title="Recharges & cartes cadeaux" />
        <Text style={[styles.paragraph, { color: colors.text }]}>
          MickaStore vous permet de recharger vos jeux préférés (Free Fire, Mobile
          Legends, PUBG Mobile…) et d&apos;acheter des cartes cadeaux (Google Play,
          Steam, PlayStation…) avec un paiement mobile money malgache.
        </Text>
        <Text style={[styles.paragraph, { color: colors.text }]}>
          Livraison manuelle vérifiée par notre équipe entre {deliveryHoursLabel(settings)}. Votre
          portefeuille MickaStore permet de régler plus vite et d&apos;être remboursé en
          cas de problème.
        </Text>
      </Card>

      <Card style={{ gap: 10 }}>
        <SectionTitle title="Nous contacter" />
        <InfoBanner tone="info" text={`Support : ${settings.whatsapp} · ${SUPPORT_EMAIL}`} />
        <Button
          label="Discuter sur WhatsApp"
          icon="logo-whatsapp"
          onPress={() => void Linking.openURL(whatsappLinkFor("Bonjour MickaStore 👋", settings))}
        />
      </Card>

      <View style={styles.footer}>
        <Ionicons name="shield-checkmark" size={16} color={colors.muted} />
        <Text style={[styles.footerText, { color: colors.muted }]}>
          Paiement vérifié manuellement, données protégées par Firebase.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  hero: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  logoText: {
    fontSize: 24,
    fontWeight: "900",
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
  },
  version: {
    fontSize: 11,
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  footerText: {
    fontSize: 11,
  },
});
