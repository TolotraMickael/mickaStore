import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  EMPTY_PAYMENT,
  PaymentForm,
  validatePayment,
  type PaymentValues,
} from "@/components/payment-form";
import { Button, Card, EmptyState, InfoBanner, Row, SectionTitle } from "@/components/ui";
import { formatAr } from "@/lib/format";
import { createOrder } from "@/lib/orders-api";
import { isStoreOpenNow } from "@/lib/store-settings-api";
import { useTheme } from "@/lib/theme";
import { useStoreSettingsStore } from "@/store/settings";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import type { OrderItem } from "@/types/orders";

export default function CheckoutScreen() {
  const { colors } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const lines = useCartStore((state) => state.lines);
  const total = useCartStore((state) => state.total());
  const clear = useCartStore((state) => state.clear);
  const settings = useStoreSettingsStore((state) => state.settings);
  const closed = settings.maintenance || (settings.outsideClosed && !isStoreOpenNow(settings));

  const [payment, setPayment] = useState<PaymentValues>(() => ({
    ...EMPTY_PAYMENT,
    senderName: profile?.displayName ?? EMPTY_PAYMENT.senderName,
    senderPhone: profile?.phone ?? EMPTY_PAYMENT.senderPhone,
  }));
  const [prevProfile, setPrevProfile] = useState(profile);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (profile !== prevProfile) {
    setPrevProfile(profile);
    if (profile) {
      setPayment((current) => ({
        ...current,
        senderName: current.senderName || profile.displayName,
        senderPhone: current.senderPhone || (profile.phone ?? ""),
      }));
    }
  }

  if (lines.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState
          icon="cart-outline"
          title="Panier vide"
          message="Ajoutez une offre avant de passer au paiement."
          action={<Button label="Voir la boutique" onPress={() => router.push("/")} />}
        />
      </View>
    );
  }

  if (status !== "authenticated" && status !== "demo") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState
          icon="log-in-outline"
          title="Connectez-vous pour payer"
          message="Votre commande sera liée à votre compte MickaStore."
          action={<Button label="Se connecter" onPress={() => router.push("/auth")} />}
        />
      </View>
    );
  }

  const items: OrderItem[] = lines.map((line) => ({
    gameId: line.gameId,
    gameName: line.gameName,
    productId: line.productId,
    productName: line.productName,
    quantity: line.quantity,
    priceAr: line.priceAr,
    playerFields: line.fields,
  }));

  const onSubmit = async () => {
    setError(null);
    if (closed) {
      setError("La boutique est momentanément fermée aux nouvelles commandes. Revenez plus tard ou contactez le support.");
      return;
    }
    const validation = validatePayment(payment);
    if (validation) {
      setError(validation);
      return;
    }
    if (!profile) {
      setError("Connectez-vous pour finaliser la commande.");
      return;
    }
    setSubmitting(true);
    try {
      const order = await createOrder({
        userId: profile.uid,
        userEmail: profile.email,
        userPhone: profile.phone ?? payment.senderPhone,
        type: "order",
        items,
        totalAr: total,
        operator: payment.operator,
        senderName: payment.senderName.trim(),
        senderPhone: payment.senderPhone.trim(),
        transactionRef: payment.transactionRef.trim(),
        proofDataUrl: payment.proofDataUrl,
      });
      clear();
      router.replace({ pathname: "/order/[id]", params: { id: order.id } });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible d'enregistrer la commande. Réessayez.",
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
        <Card style={{ gap: 4 }}>
          <SectionTitle title="Récapitulatif" />
          {lines.map((line) => (
            <Row
              key={line.key}
              label={`${line.quantity}× ${line.productName}`}
              value={formatAr(line.priceAr * line.quantity)}
            />
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Row label="Total à payer" value={formatAr(total)} strong color={colors.rose} />
        </Card>

        <PaymentForm
          values={payment}
          onChange={(patch) => setPayment((current) => ({ ...current, ...patch }))}
          submitLabel={`Payer ${formatAr(total)}`}
          submitting={submitting}
          onSubmit={onSubmit}
          error={error}
          disabled={closed || submitting}
        />

        {closed ? (
          <InfoBanner tone="warning" text="Boutique en maintenance ou hors horaires d'ouverture : les nouvelles commandes sont suspendues." />
        ) : null}

        <InfoBanner
          tone="info"
          text="La commande passe « en attente » puis « en traitement » dès que l'admin vérifie le paiement."
        />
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
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 8,
  },
});
