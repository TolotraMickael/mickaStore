import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Field, InfoBanner } from "@/components/ui";
import { compressProof } from "@/lib/proof";
import {
  findPaymentOperator,
  getEnabledPaymentOperators,
} from "@/lib/store-settings-api";
import { useStoreSettingsStore } from "@/store/settings";
import { useTheme } from "@/lib/theme";

export interface PaymentValues {
  operator: string;
  senderName: string;
  senderPhone: string;
  transactionRef: string;
  proofDataUrl: string | null;
}

export const EMPTY_PAYMENT: PaymentValues = {
  operator: "yas",
  senderName: "",
  senderPhone: "",
  transactionRef: "",
  proofDataUrl: null,
};

export function PaymentForm({
  values,
  onChange,
  submitLabel,
  submitting,
  onSubmit,
  error,
  disabled,
}: {
  values: PaymentValues;
  onChange: (patch: Partial<PaymentValues>) => void;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: () => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const settings = useStoreSettingsStore((state) => state.settings);
  const operators = getEnabledPaymentOperators(settings);
  const [compressing, setCompressing] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const operator = findPaymentOperator(values.operator, settings) ?? operators[0];
  const activeOperatorId = operator?.id ?? operators[0]?.id;

  const pickProof = async () => {
    setProofError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setProofError("Autorisez l'accès aux photos pour joindre la preuve.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
      allowsMultipleSelection: false,
    });
    if (result.canceled || !result.assets[0]) return;
    setCompressing(true);
    try {
      const dataUrl = await compressProof(result.assets[0].uri);
      onChange({ proofDataUrl: dataUrl });
    } catch (caught) {
      setProofError(
        caught instanceof Error ? caught.message : "Impossible de traiter la capture.",
      );
    } finally {
      setCompressing(false);
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <View>
        <Text style={[styles.label, { color: colors.text }]}>Opérateur de paiement</Text>
        <View style={styles.operators}>
          {operators.map((item) => {
            const active = item.id === activeOperatorId;
            return (
              <Pressable
                key={item.id}
                onPress={() => onChange({ operator: item.id })}
                style={[
                  styles.operator,
                  {
                    borderColor: active ? item.color : colors.border,
                    backgroundColor: active ? `${item.color}18` : colors.surface,
                  },
                ]}
              >
                <View style={[styles.operatorDot, { backgroundColor: item.color }]} />
                <Text style={[styles.operatorName, { color: colors.text }]}>
                  {item.shortName}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {operator ? (
        <View
          style={[
            styles.operatorInfo,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.operatorInfoLabel, { color: colors.muted }]}>
            Envoyez le montant au
          </Text>
          <Text style={[styles.operatorNumber, { color: colors.text }]}>
            {operator.number}
          </Text>
          <Text style={[styles.operatorHolder, { color: colors.muted }]}>
            {operator.holder} · {operator.name}
          </Text>
        </View>
      ) : null}

      <Field
        label="Nom sur le compte mobile money"
        value={values.senderName}
        onChangeText={(text) => onChange({ senderName: text })}
        placeholder="Ex : Rakoto Jean"
        autoComplete="name"
      />
      <Field
        label="Téléphone utilisé pour le paiement"
        value={values.senderPhone}
        onChangeText={(text) => onChange({ senderPhone: text })}
        placeholder="Ex : 034 12 345 67"
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <Field
        label="Référence de la transaction"
        value={values.transactionRef}
        onChangeText={(text) => onChange({ transactionRef: text.toUpperCase() })}
        placeholder="Ex : 1234567890"
        autoCapitalize="characters"
      />

      <View>
        <Text style={[styles.label, { color: colors.text }]}>Capture de la transaction</Text>
        <Pressable
          onPress={pickProof}
          disabled={compressing}
          style={[
            styles.proof,
            { borderColor: colors.border, backgroundColor: colors.surfaceAlt },
          ]}
        >
          {compressing ? (
            <View style={styles.proofEmpty}>
              <ActivityIndicator color={colors.rose} />
              <Text style={[styles.proofHint, { color: colors.muted }]}>
                Compression de la capture…
              </Text>
            </View>
          ) : values.proofDataUrl ? (
            <Image
              source={{ uri: values.proofDataUrl }}
              style={styles.proofImage}
              resizeMode="contain"
              accessibilityLabel="Aperçu de la preuve"
            />
          ) : (
            <View style={styles.proofEmpty}>
              <Ionicons name="image-outline" size={26} color={colors.muted} />
              <Text style={[styles.proofHint, { color: colors.muted }]}>
                Joindre une capture (facultatif mais recommandé)
              </Text>
            </View>
          )}
        </Pressable>
        {values.proofDataUrl ? (
          <Pressable onPress={() => onChange({ proofDataUrl: null })} style={styles.removeProof}>
            <Text style={{ color: colors.red, fontSize: 12, fontWeight: "700" }}>
              Retirer la capture
            </Text>
          </Pressable>
        ) : null}
        {proofError ? (
          <Text style={{ color: colors.red, fontSize: 12, marginTop: 4 }}>{proofError}</Text>
        ) : null}
      </View>

      <InfoBanner
        tone="warning"
        text="Votre commande est vérifiée manuellement. Gardez la capture et la référence jusqu'à la livraison."
      />

      {error ? <InfoBanner tone="danger" text={error} /> : null}

      <Button
        label={submitLabel}
        onPress={onSubmit}
        loading={submitting}
        disabled={disabled}
      />
    </View>
  );
}

export function validatePayment(values: PaymentValues): string | null {
  if (!values.operator) return "Choisissez un opérateur de paiement.";
  if (!values.senderName.trim()) return "Indiquez le nom sur le compte mobile money.";
  if (!values.senderPhone.trim()) return "Indiquez le téléphone utilisé pour le paiement.";
  if (!values.transactionRef.trim()) return "Indiquez la référence de la transaction.";
  return null;
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  operators: {
    flexDirection: "row",
    gap: 8,
  },
  operator: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 11,
  },
  operatorDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  operatorName: {
    fontSize: 13,
    fontWeight: "700",
  },
  operatorInfo: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  operatorInfoLabel: {
    fontSize: 11,
  },
  operatorNumber: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  operatorHolder: {
    fontSize: 11,
  },
  proof: {
    borderWidth: 1,
    borderRadius: 12,
    borderStyle: "dashed",
    minHeight: 120,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  proofEmpty: {
    alignItems: "center",
    gap: 8,
    padding: 18,
  },
  proofHint: {
    fontSize: 12,
    textAlign: "center",
  },
  proofImage: {
    width: "100%",
    height: 180,
  },
  removeProof: {
    alignSelf: "flex-start",
    marginTop: 6,
  },
});
