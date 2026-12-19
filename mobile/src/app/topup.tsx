import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  EMPTY_PAYMENT,
  PaymentForm,
  validatePayment,
  type PaymentValues,
} from "@/components/payment-form";
import { Badge, Button, Card, InfoBanner, SectionTitle } from "@/components/ui";
import { formatAr } from "@/lib/format";
import { createOrder } from "@/lib/orders-api";
import { deliveryHoursLabel, isStoreOpenNow } from "@/lib/store-settings-api";
import { useTheme } from "@/lib/theme";
import { useStoreSettingsStore } from "@/store/settings";
import { useAuthStore } from "@/store/auth";

const PRESETS = [5_000, 10_000, 25_000, 50_000, 100_000];

export default function TopupScreen() {
  const { colors } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const settings = useStoreSettingsStore((state) => state.settings);
  const closed = settings.maintenance || (settings.outsideClosed && !isStoreOpenNow(settings));

  const [amount, setAmount] = useState(10_000);
  const [custom, setCustom] = useState("");
  const [payment, setPayment] = useState<PaymentValues>({
    ...EMPTY_PAYMENT,
    senderName: profile?.displayName ?? "",
    senderPhone: profile?.phone ?? "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveAmount = custom ? Number(custom) : amount;

  if (status !== "authenticated" && status !== "demo") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: "center", alignItems: "center", gap: 14 }}>
        <Text style={{ color: colors.muted, textAlign: "center" }}>
          Connectez-vous pour recharger votre portefeuille.
        </Text>
        <Button label="Se connecter" onPress={() => router.push("/auth")} />
      </View>
    );
  }

  const submit = async () => {
    setError(null);
    if (closed) {
      setError("La boutique est momentanément fermée aux nouvelles recharges. Revenez plus tard ou contactez le support.");
      return;
    }
    const validation = validatePayment(payment);
    if (validation) {
      setError(validation);
      return;
    }
    if (!profile) {
      setError("Connectez-vous pour recharger.");
      return;
    }
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < 1_000) {
      setError("Le montant minimum est de 1 000 Ar.");
      return;
    }
    setSubmitting(true);
    try {
      const order = await createOrder({
        userId: profile.uid,
        userEmail: profile.email,
        userPhone: profile.phone ?? payment.senderPhone,
        type: "wallet_topup",
        items: [
          {
            gameId: "wallet",
            gameName: "Portefeuille MickaStore",
            productId: `wallet-${effectiveAmount}`,
            productName: `Recharge ${formatAr(effectiveAmount)}`,
            quantity: 1,
            priceAr: effectiveAmount,
            playerFields: {},
          },
        ],
        totalAr: effectiveAmount,
        operator: payment.operator,
        senderName: payment.senderName.trim() || profile.displayName,
        senderPhone: payment.senderPhone.trim(),
        transactionRef: payment.transactionRef.trim(),
        proofDataUrl: payment.proofDataUrl,
      });
      router.replace({ pathname: "/order/[id]", params: { id: order.id } });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Impossible de créer la recharge.",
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
        <Card style={{ gap: 12 }}>
          <SectionTitle
            title="Montant à recharger"
            action={<Badge label="Min. 1 000 Ar" tone="muted" />}
          />
          <View style={styles.presets}>
            {PRESETS.map((preset) => {
              const active = !custom && amount === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => {
                    setAmount(preset);
                    setCustom("");
                  }}
                  style={[
                    styles.preset,
                    {
                      borderColor: active ? colors.rose : colors.border,
                      backgroundColor: active ? colors.roseSoft : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? colors.rose : colors.text },
                    ]}
                  >
                    {formatAr(preset)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={custom}
            onChangeText={(text) => setCustom(text.replace(/[^\d]/g, ""))}
            placeholder="Autre montant (Ar)"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            style={[
              styles.custom,
              {
                color: colors.text,
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          />
          <Text style={[styles.total, { color: colors.text }]}>
            Vous serez crédité de{" "}
            <Text style={{ color: colors.rose }}>{formatAr(effectiveAmount || 0)}</Text>
          </Text>
        </Card>

        <PaymentForm
          values={payment}
          onChange={(patch) => setPayment((current) => ({ ...current, ...patch }))}
          submitLabel={`Recharger ${formatAr(effectiveAmount || 0)}`}
          submitting={submitting}
          onSubmit={submit}
          error={error}
          disabled={closed || submitting}
        />

        <InfoBanner
          tone="info"
          text={`Le solde est crédité après vérification manuelle de la preuve (${deliveryHoursLabel(settings)}).`}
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
  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  preset: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  presetText: {
    fontSize: 13,
    fontWeight: "800",
  },
  custom: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  total: {
    fontSize: 13,
  },
});
