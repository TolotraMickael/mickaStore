import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Badge, Button, EmptyState, Loader, SectionTitle } from "@/components/ui";
import { formatAr, formatDate } from "@/lib/format";
import { listWalletTransactions } from "@/lib/wallet-api";
import { deliveryHoursLabel } from "@/lib/store-settings-api";
import { useTheme } from "@/lib/theme";
import { useStoreSettingsStore } from "@/store/settings";
import { useAuthStore } from "@/store/auth";
import type { WalletTransaction } from "@/types/catalog";

const TYPE_META: Record<
  WalletTransaction["type"],
  { icon: keyof typeof Ionicons.glyphMap; positive: boolean; label: string }
> = {
  topup: { icon: "arrow-down", positive: true, label: "Recharge" },
  order: { icon: "arrow-up", positive: false, label: "Achat" },
  refund: { icon: "refresh", positive: true, label: "Remboursement" },
  transfer_in: { icon: "arrow-down", positive: true, label: "Transfert reçu" },
  transfer_out: { icon: "arrow-up", positive: false, label: "Transfert envoyé" },
};

export default function WalletScreen() {
  const { colors } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const settings = useStoreSettingsStore((state) => state.settings);

  const [transactions, setTransactions] = useState<WalletTransaction[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) {
      setTransactions([]);
      return;
    }
    await refreshProfile();
    setTransactions(await listWalletTransactions(profile.uid));
  }, [profile, refreshProfile]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (status !== "authenticated" && status !== "demo") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState
          icon="wallet-outline"
          title="Votre portefeuille"
          message="Connectez-vous pour voir votre solde et recharger en mobile money."
          action={<Button label="Se connecter" onPress={() => router.push("/auth")} />}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.rose}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <LinearGradient
        colors={[colors.rose, colors.purple]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceTop}>
          <Ionicons name="wallet" size={22} color="#FFFFFF" />
          <Text style={styles.balanceLabel}>Solde disponible</Text>
        </View>
        <Text style={styles.balanceValue}>{formatAr(profile?.balanceAr ?? 0)}</Text>
        <Text style={styles.balanceHint}>
          Paiement instantané de vos recharges et cartes cadeaux.
        </Text>
        <Pressable
          onPress={() => router.push("/topup")}
          style={({ pressed }) => [styles.topupButton, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Ionicons name="add-circle" size={18} color={colors.rose} />
          <Text style={[styles.topupText, { color: colors.rose }]}>
            Recharger le portefeuille
          </Text>
        </Pressable>
      </LinearGradient>

      <View>
        <SectionTitle title="Transactions" />
        {!transactions ? (
          <Loader />
        ) : transactions.length === 0 ? (
          <EmptyState
            icon="swap-horizontal-outline"
            title="Aucune transaction"
            message="Vos recharges et achats s'afficheront ici."
          />
        ) : (
          transactions.map((transaction) => {
            const meta = TYPE_META[transaction.type];
            return (
              <View
                key={transaction.id}
                style={[
                  styles.tx,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.txIcon,
                    {
                      backgroundColor: meta.positive
                        ? `${colors.green}1F`
                        : `${colors.rose}1F`,
                    },
                  ]}
                >
                  <Ionicons
                    name={meta.icon}
                    size={16}
                    color={meta.positive ? colors.green : colors.rose}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.txLabel, { color: colors.text }]} numberOfLines={1}>
                    {transaction.label || meta.label}
                  </Text>
                  <Text style={[styles.txDate, { color: colors.muted }]}>
                    {formatDate(transaction.createdAt)}
                  </Text>
                  <Text style={[styles.txBalance, { color: colors.muted }]}>
                    Avant {formatAr(transaction.balanceBeforeAr)} → Après{" "}
                    {formatAr(transaction.balanceAfterAr)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: meta.positive ? colors.green : colors.text },
                  ]}
                >
                  {meta.positive ? "+" : "−"}
                  {formatAr(Math.abs(transaction.amountAr))}
                </Text>
              </View>
            );
          })
        )}
      </View>

      <Badge label={`Vérification manuelle ${deliveryHoursLabel(settings)}`} tone="muted" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 20,
  },
  balanceCard: {
    borderRadius: 20,
    padding: 18,
    gap: 6,
  },
  balanceTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  balanceLabel: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    fontWeight: "600",
  },
  balanceValue: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    marginTop: 4,
  },
  balanceHint: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
  },
  topupButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 12,
  },
  topupText: {
    fontSize: 14,
    fontWeight: "800",
  },
  tx: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  txLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  txDate: {
    fontSize: 11,
    marginTop: 1,
  },
  txBalance: {
    fontSize: 10,
    marginTop: 1,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: "800",
  },
});
