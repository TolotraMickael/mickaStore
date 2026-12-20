import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MickaStorePayCard } from "@/components/mickastore-pay-card";
import { Badge, Button, Card, EmptyState, Loader, SectionTitle } from "@/components/ui";
import { formatAr, formatDate } from "@/lib/format";
import { listWalletTransactions } from "@/lib/wallet-api";
import { deliveryHoursLabel } from "@/lib/store-settings-api";
import {
  clearWalletPin,
  hasWalletPin,
  setWalletPin,
  verifyWalletPin,
} from "@/lib/wallet-lock";
import { palette, useTheme } from "@/lib/theme";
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
  const { colors, dark } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const settings = useStoreSettingsStore((state) => state.settings);

  const [transactions, setTransactions] = useState<WalletTransaction[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(false);
  const [unlocked, setUnlocked] = useState(true);
  const [setupMode, setSetupMode] = useState<"none" | "set-pin">("none");
  const [pinInput, setPinInput] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  useEffect(() => {
    void (async () => {
      const configured = await hasWalletPin();
      setPinConfigured(configured);
      setUnlocked(!configured);
    })();
  }, [profile?.uid]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleUnlock = async () => {
    if (pinInput.length !== 5) {
      setPinError("Le PIN doit contenir 5 chiffres.");
      return;
    }
    setBusy(true);
    try {
      const ok = await verifyWalletPin(pinInput);
      if (!ok) {
        setPinError("PIN incorrect.");
        return;
      }
      setUnlocked(true);
      setPinInput("");
      setPinError(null);
    } finally {
      setBusy(false);
    }
  };

  const handleSetPin = async () => {
    if (!/^\d{5}$/.test(pinInput)) {
      setPinError("Le PIN doit contenir 5 chiffres.");
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError("Les deux PIN ne correspondent pas.");
      return;
    }
    setBusy(true);
    try {
      await setWalletPin(pinInput);
      setPinConfigured(true);
      setUnlocked(true);
      setSetupMode("none");
      setPinInput("");
      setPinConfirm("");
      setPinError(null);
    } finally {
      setBusy(false);
    }
  };

  const removePin = async () => {
    await clearWalletPin();
    setPinConfigured(false);
    setUnlocked(true);
    setSetupMode("none");
    setPinInput("");
    setPinConfirm("");
    setPinError(null);
  };

  if (status !== "authenticated" && status !== "demo") {
    return (
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.page}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Mon portefeuille</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Gérez votre solde, vos dépôts Mobile Money et vos transferts.
          </Text>
        </View>
        <Card style={styles.emptyCard}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.roseSoft }]}>
            <Ionicons name="wallet-outline" size={24} color={colors.rose} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Connectez-vous pour continuer</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Consultez votre solde, rechargez et suivez vos transactions.
          </Text>
          <View style={{ width: "100%", marginTop: 8 }}>
            <Button label="Se connecter" onPress={() => router.push("/auth")} />
          </View>
        </Card>
      </ScrollView>
    );
  }

  if (pinConfigured && !unlocked) {
    return (
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.page}>
        <Card style={styles.lockCard}>
          <View style={[styles.lockIcon, { backgroundColor: colors.roseSoft }]}>
            <Ionicons name="lock-closed" size={22} color={colors.rose} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text, marginTop: 8 }]}>
            Portefeuille verrouillé
          </Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Entrez votre PIN à 5 chiffres pour accéder à votre solde.
          </Text>
          <View style={{ width: "100%", marginTop: 10, gap: 10 }}>
            <TextInput
              value={pinInput}
              onChangeText={(v) => setPinInput(v.replace(/\D/g, "").slice(0, 5))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={5}
              placeholder="PIN (5 chiffres)"
              placeholderTextColor={colors.muted}
              style={[
                styles.pinInput,
                { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceAlt },
              ]}
            />
            {pinError ? <Text style={[styles.errorText, { color: colors.red }]}>{pinError}</Text> : null}
            <Button label={busy ? "Vérification..." : "Déverrouiller"} onPress={() => void handleUnlock()} disabled={busy} />
            <Button
              label="J'ai oublié mon PIN"
              variant="ghost"
              onPress={() => {
                setSetupMode("set-pin");
                setUnlocked(true);
                setPinInput("");
                setPinError(null);
              }}
            />
          </View>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.page}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.rose} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>Mon portefeuille</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Gérez votre solde, vos dépôts Mobile Money et vos transferts.
          </Text>
        </View>
        {pinConfigured ? (
          <Pressable
            onPress={() => {
              setUnlocked(false);
              setPinInput("");
              setPinError(null);
            }}
            style={({ pressed }) => [
              styles.lockBtn,
              { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={14} color={colors.text} />
            <Text style={[styles.lockBtnText, { color: colors.text }]}>Verrouiller</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.walletCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <MickaStorePayCard
          balance={profile?.balanceAr ?? 0}
          holderName={profile?.displayName || "Utilisateur MickaStore"}
          cardId={`MS-${(profile?.uid || "0000").slice(0, 4).toUpperCase()}-2026`}
          vipBadge="VIP • CASHBACK 2%"
        />

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => router.push("/topup")}
            style={({ pressed }) => [
              styles.actionBase,
              { borderColor: colors.rose, backgroundColor: colors.dangerBg, opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Ionicons name="add" size={16} color={colors.rose} />
            <Text style={[styles.actionText, { color: colors.rose}]}>Recharger</Text>
          </Pressable>
          <View style={[styles.actionBase, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="arrow-up-right-box-outline" size={15} color={colors.muted} />
            <Text style={[styles.actionText, { color: colors.muted }]}>Transférer</Text>
          </View>
          <View style={[styles.actionBase, { borderColor: colors.border, backgroundColor: colors.surfaceAlt}]}>
            <Ionicons name="swap-horizontal" size={15} color={colors.muted} />
            <Text style={[styles.actionText, { color: colors.muted }]}>Convertir</Text>
          </View>
        </View>
      </View>

      <Card style={{ gap: 10 }}>
        <View style={styles.securityTop}>
          <View style={[styles.securityIcon, { backgroundColor: `${colors.green}18`, borderColor: `${colors.green}44` }]}>
            <Ionicons name="shield-checkmark" size={18} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.securityTitleRow}>
              <Text style={[styles.securityTitle, { color: colors.text }]}>Sécurité du portefeuille</Text>
              <View style={[styles.pinPill, { borderColor: pinConfigured ? `${colors.green}44` : colors.border, backgroundColor: pinConfigured ? `${colors.green}14` : colors.surfaceAlt }]}>
                <View style={[styles.pinDot, { backgroundColor: pinConfigured ? colors.green : colors.muted }]} />
                <Text style={[styles.pinPillText, { color: pinConfigured ? colors.green : colors.muted }]}>
                  {pinConfigured ? "PIN activé" : "PIN désactivé"}
                </Text>
              </View>
            </View>
            <Text style={[styles.securityText, { color: colors.muted }]}>
              Accès protégé localement sur cet appareil par code PIN à 5 chiffres.
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text style={[styles.securityHint, { color: colors.muted }]}>
          Le PIN protège l&apos;accès à cet écran. Vos transactions restent sécurisées par votre compte.
        </Text>

        {setupMode === "set-pin" ? (
          <View style={{ gap: 10, marginTop: 4 }}>
            <TextInput
              value={pinInput}
              onChangeText={(v) => setPinInput(v.replace(/\D/g, "").slice(0, 5))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={5}
              placeholder="Nouveau PIN (5 chiffres)"
              placeholderTextColor={colors.muted}
              style={[styles.pinInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceAlt }]}
            />
            <TextInput
              value={pinConfirm}
              onChangeText={(v) => setPinConfirm(v.replace(/\D/g, "").slice(0, 5))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={5}
              placeholder="Confirmer le PIN"
              placeholderTextColor={colors.muted}
              style={[styles.pinInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceAlt }]}
            />
            {pinError ? <Text style={[styles.errorText, { color: colors.red }]}>{pinError}</Text> : null}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><Button label="Enregistrer" onPress={() => void handleSetPin()} loading={busy} /></View>
              <View style={{ flex: 1 }}><Button label="Annuler" variant="outline" onPress={() => { setSetupMode("none"); setPinInput(""); setPinConfirm(""); setPinError(null); }} /></View>
            </View>
          </View>
        ) : (
          <View style={styles.securityActions}>
            <Button
              label={pinConfigured ? "Modifier le PIN" : "Configurer le PIN"}
              variant="outline"
              onPress={() => {
                setSetupMode("set-pin");
                setPinError(null);
                setPinInput("");
                setPinConfirm("");
              }}
            />
            {pinConfigured ? <Button label="Désactiver" variant="ghost" onPress={() => void removePin()} /> : null}
          </View>
        )}
      </Card>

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
                style={[styles.tx, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: meta.positive ? `${colors.green}1F` : `${colors.rose}1F` },
                  ]}
                >
                  <Ionicons name={meta.icon} size={16} color={meta.positive ? colors.green : colors.rose} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.txLabel, { color: colors.text }]} numberOfLines={1}>
                    {transaction.label || meta.label}
                  </Text>
                  <Text style={[styles.txDate, { color: colors.muted }]}>{formatDate(transaction.createdAt)}</Text>
                  <Text style={[styles.txBalance, { color: colors.muted }]}>
                    Avant {formatAr(transaction.balanceBeforeAr)} → Après {formatAr(transaction.balanceAfterAr)}
                  </Text>
                </View>
                <Text style={[styles.txAmount, { color: meta.positive ? colors.green : colors.text }]}>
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
  page: { padding: 16, paddingBottom: 120, gap: 16 },
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  title: { fontSize: 24, fontWeight: "900", letterSpacing: -0.3 },
  subtitle: { marginTop: 4, fontSize: 13, lineHeight: 18 },
  lockBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  lockBtnText: { fontSize: 12, fontWeight: "700" },
  walletCard: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 14 },
  actionsRow: { flexDirection: "row", gap: 10 },
  actionBase: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 8 },
  actionText: { fontSize: 12, fontWeight: "800" },
  securityTop: { flexDirection: "row", gap: 12 },
  securityIcon: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  securityTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  securityTitle: { fontSize: 15, fontWeight: "800" },
  pinPill: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  pinDot: { width: 6, height: 6, borderRadius: 3 },
  pinPillText: { fontSize: 10, fontWeight: "700" },
  securityText: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  divider: { height: StyleSheet.hairlineWidth },
  securityHint: { fontSize: 11, lineHeight: 17 },
  securityActions: { flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 4 },
  pinInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  tx: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10 },
  txIcon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  txLabel: { fontSize: 13, fontWeight: "700" },
  txDate: { fontSize: 11, marginTop: 1 },
  txBalance: { fontSize: 10, marginTop: 1 },
  txAmount: { fontSize: 13, fontWeight: "800" },
  emptyCard: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 18, gap: 8 },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptyText: { fontSize: 13, lineHeight: 19, textAlign: "center", maxWidth: 280 },
  errorText: { fontSize: 12, lineHeight: 17 },
  lockCard: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 18, gap: 6 },
  lockIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});
