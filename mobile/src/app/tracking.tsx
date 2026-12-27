import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBadge } from "@/components/catalog";
import { Button, Card, InfoBanner, Row, SectionTitle } from "@/components/ui";
import { formatAr, formatDate } from "@/lib/format";
import { trackOrder } from "@/lib/orders-api";
import { useTheme } from "@/lib/theme";
import {
  ORDER_STATUS_LABELS,
  type Order,
} from "@/types/orders";

export default function TrackingScreen() {
  const { colors } = useTheme();
  const [reference, setReference] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    const value = reference.trim().toUpperCase();
    if (!value) {
      setError("Saisissez la référence de votre commande (ex : MS-2026-ABC123).");
      return;
    }
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const found = await trackOrder(value);
      if (!found) {
        setError("Aucune commande trouvée avec cette référence.");
      } else {
        setOrder(found);
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Recherche impossible pour le moment.",
      );
    } finally {
      setLoading(false);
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
        <View style={styles.header}>
          <View style={[styles.icon, { backgroundColor: colors.roseSoft }]}>
            <Ionicons name="search" size={24} color={colors.rose} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Suivre ma commande</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Entrez la référence reçue après le paiement pour voir l&apos;avancement en temps réel.
          </Text>
        </View>

        <Card style={{ gap: 12 }}>
          <TextInput
            value={reference}
            onChangeText={(text) => setReference(text.toUpperCase())}
            placeholder="MS-2026-ABC123"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          />
          <Button label="Rechercher" icon="search" loading={loading} onPress={search} />
          {error ? <InfoBanner tone="danger" text={error} /> : null}
        </Card>

        {order ? (
          <Card style={{ gap: 8 }}>
            <View style={styles.orderHead}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.reference, { color: colors.text }]}>
                  {order.reference}
                </Text>
                <Text style={[styles.date, { color: colors.muted }]}>
                  {formatDate(order.createdAt)}
                </Text>
              </View>
              <StatusBadge status={order.status} />
            </View>

            <View style={{ gap: 2 }}>
              {order.items.map((item) => (
                <Row
                  key={`${item.productId}-${item.productName}`}
                  label={`${item.quantity}× ${item.productName}`}
                  value={item.gameName}
                />
              ))}
              <Row label="Total" value={formatAr(order.totalAr)} strong />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <SectionTitle title="Étapes" />
            {order.timeline.map((entry, index) => {
              const active = index === order.timeline.length - 1;
              return (
                <View key={`${entry.status}-${entry.at}`} style={styles.step}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: active ? colors.rose : colors.border },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stepTitle, { color: colors.text }]}>
                      {ORDER_STATUS_LABELS[entry.status]}
                    </Text>
                    <Text style={[styles.stepDate, { color: colors.muted }]}>
                      {formatDate(entry.at)}
                    </Text>
                  </View>
                </View>
              );
            })}
            {order.deliveryNote ? (
              <InfoBanner tone="success" text={order.deliveryNote} />
            ) : null}
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
  header: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    paddingHorizontal: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    letterSpacing: 1,
  },
  orderHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  reference: {
    fontSize: 16,
    fontWeight: "900",
  },
  date: {
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 4,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 4,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  stepDate: {
    fontSize: 11,
    marginTop: 1,
  },
});
