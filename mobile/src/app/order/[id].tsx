import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
} from "react-native";
import { StatusBadge } from "@/components/catalog";
import {
  EMPTY_PAYMENT,
  PaymentForm,
  validatePayment,
  type PaymentValues,
} from "@/components/payment-form";
import { Button, Card, InfoBanner, Loader, Row, SectionTitle } from "@/components/ui";
import { formatAr, formatDate } from "@/lib/format";
import { findPaymentOperator } from "@/lib/store-settings-api";
import { attachProof, getOrder, getProofDataUrl } from "@/lib/orders-api";
import { useTheme } from "@/lib/theme";
import { useAuthStore } from "@/store/auth";
import { useStoreSettingsStore } from "@/store/settings";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "@/types/orders";

const TIMELINE_HINT: Record<OrderStatus, string> = {
  pending: "Nous attendons la vérification de votre paiement.",
  processing: "Paiement reçu, la livraison est en cours.",
  delivered: "Commande livrée. Merci pour votre confiance !",
  rejected: "Le paiement n'a pas pu être vérifié. Contactez le support.",
  refunded: "La commande a été remboursée sur votre portefeuille.",
};

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const profile = useAuthStore((state) => state.profile);
  const settings = useStoreSettingsStore((state) => state.settings);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [payment, setPayment] = useState<PaymentValues>(EMPTY_PAYMENT);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const next = await getOrder(id);
      if (!next) {
        setError("Commande introuvable.");
        return;
      }
      setOrder(next);
      navigation.setOptions({ title: next.reference });
      setPayment({
        operator: next.operator || "yas",
        senderName: next.senderName || profile?.displayName || "",
        senderPhone: next.senderPhone || profile?.phone || "",
        transactionRef: next.transactionRef,
        proofDataUrl: null,
      });
      setShowForm(next.status === "pending" && !next.transactionRef);
      if (next.proofPath) {
        try {
          setProof(await getProofDataUrl(next.proofPath));
        } catch {
          setProof(null);
        }
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Impossible de charger la commande.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, navigation, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Loader label="Chargement de la commande…" />;

  if (error || !order) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.muted }}>{error ?? "Commande introuvable."}</Text>
      </View>
    );
  }

  const canComplete = order.status === "pending" || order.status === "processing";
  const operator = findPaymentOperator(order.operator, settings);

  const submit = async () => {
    setFormError(null);
    const validation = validatePayment(payment);
    if (validation) {
      setFormError(validation);
      return;
    }
    setSubmitting(true);
    try {
      await attachProof(order, {
        operator: payment.operator,
        senderName: payment.senderName.trim(),
        senderPhone: payment.senderPhone.trim(),
        transactionRef: payment.transactionRef.trim(),
        proofDataUrl: payment.proofDataUrl,
      });
      await load();
      if (payment.proofDataUrl) setProof(payment.proofDataUrl);
      setShowForm(false);
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Impossible d'envoyer le paiement.",
      );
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
        <Card style={{ gap: 10 }}>
          <View style={styles.head}>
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
          <InfoBanner
            tone={
              order.status === "delivered"
                ? "success"
                : order.status === "rejected"
                  ? "danger"
                  : order.status === "pending"
                    ? "warning"
                    : "info"
            }
            text={TIMELINE_HINT[order.status]}
          />
        </Card>

        <Card style={{ gap: 2 }}>
          <SectionTitle title="Articles" />
          {order.items.map((item) => (
            <View key={`${item.productId}-${item.productName}`} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {item.quantity}× {item.productName}
                </Text>
                <Text style={[styles.itemMeta, { color: colors.muted }]}>
                  {item.gameName}
                  {Object.entries(item.playerFields)
                    .filter(([, value]) => value)
                    .map(([key, value]) => ` · ${key}: ${value}`)
                    .join("")}
                </Text>
              </View>
              <Text style={[styles.itemPrice, { color: colors.text }]}>
                {formatAr(item.priceAr * item.quantity)}
              </Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row label="Total" value={formatAr(order.totalAr)} strong color={colors.rose} />
        </Card>

        <Card style={{ gap: 6 }}>
          <SectionTitle title="Paiement" />
          <Row label="Opérateur" value={operator?.name ?? (order.operator || "—")} />
          <Row label="Numéro payeur" value={order.senderPhone || "—"} />
          <Row label="Nom" value={order.senderName || "—"} />
          <Row label="Référence" value={order.transactionRef || "—"} />

          {proof ? (
            <View style={{ marginTop: 8 }}>
              <Text style={[styles.proofLabel, { color: colors.muted }]}>
                Capture de la transaction
              </Text>
              <Image
                source={{ uri: proof }}
                style={[styles.proofImage, { borderColor: colors.border }]}
                resizeMode="contain"
                accessibilityLabel="Preuve de paiement"
              />
            </View>
          ) : null}

          {canComplete ? (
            <Button
              label={showForm ? "Masquer le formulaire" : "Poursuivre le paiement"}
              variant="outline"
              size="sm"
              icon="card-outline"
              onPress={() => setShowForm((value) => !value)}
              style={{ marginTop: 8 }}
            />
          ) : null}
        </Card>

        {canComplete && showForm ? (
          <Card style={{ gap: 14 }}>
            <SectionTitle title="Compléter le paiement" />
            <PaymentForm
              values={payment}
              onChange={(patch) => setPayment((current) => ({ ...current, ...patch }))}
              submitLabel="Envoyer la preuve"
              submitting={submitting}
              onSubmit={submit}
              error={formError}
            />
          </Card>
        ) : null}

        <Card style={{ gap: 14 }}>
          <SectionTitle title="Suivi" />
          {order.timeline.map((entry, index) => {
            const active = index === order.timeline.length - 1;
            return (
              <View key={`${entry.status}-${entry.at}`} style={styles.timelineRow}>
                <View style={styles.timelineMark}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor: active ? colors.rose : colors.border,
                      },
                    ]}
                  />
                  {index < order.timeline.length - 1 ? (
                    <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                  ) : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 14 }}>
                  <Text style={[styles.timelineTitle, { color: colors.text }]}>
                    {ORDER_STATUS_LABELS[entry.status]}
                  </Text>
                  <Text style={[styles.timelineDate, { color: colors.muted }]}>
                    {formatDate(entry.at)}
                  </Text>
                  {entry.note ? (
                    <Text style={[styles.timelineNote, { color: colors.muted }]}>
                      {entry.note}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
          {order.deliveryNote ? (
            <InfoBanner tone="success" text={order.deliveryNote} />
          ) : null}
        </Card>

        <Pressable
          onPress={() => navigation.setOptions({ title: order.reference })}
          style={styles.hint}
        >
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.muted} />
          <Text style={[styles.hintText, { color: colors.muted }]}>
            Conservez la référence {order.reference} pour le support.
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  reference: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  date: {
    fontSize: 11,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  itemName: {
    fontSize: 13,
    fontWeight: "700",
  },
  itemMeta: {
    fontSize: 11,
    marginTop: 1,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
  proofLabel: {
    fontSize: 11,
    marginBottom: 6,
  },
  proofImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    borderWidth: 1,
  },
  timelineRow: {
    flexDirection: "row",
    gap: 10,
  },
  timelineMark: {
    alignItems: "center",
    width: 12,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 3,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 3,
    marginBottom: 3,
  },
  timelineTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  timelineDate: {
    fontSize: 11,
    marginTop: 1,
  },
  timelineNote: {
    fontSize: 11,
    marginTop: 3,
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 6,
  },
  hintText: {
    fontSize: 11,
  },
});
