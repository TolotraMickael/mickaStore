import { Ionicons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBadge } from "@/components/catalog";
import { Button, Card, EmptyState, Loader } from "@/components/ui";
import { formatAr, formatDate } from "@/lib/format";
import { listMyOrders } from "@/lib/orders-api";
import { useTheme } from "@/lib/theme";
import { useAuthStore } from "@/store/auth";
import type { Order } from "@/types/orders";

export default function OrdersScreen() {
  const { colors } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) {
      setOrders([]);
      return;
    }
    try {
      setError(null);
      setOrders(await listMyOrders(profile.uid));
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Impossible de charger les commandes.",
      );
      setOrders([]);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (status !== "authenticated" && status !== "demo") {
    return (
      <ScrollView
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.page}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>Mes commandes</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              Suivez vos recharges et cartes cadeaux en temps réel.
            </Text>
          </View>
        </View>

        <Card style={styles.emptyCard}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.roseSoft }]}>
            <Ionicons name="receipt-outline" size={24} color={colors.rose} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Connectez-vous pour continuer</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Retrouvez vos commandes, ou suivez une commande avec son numéro.
          </Text>
          <View style={styles.emptyActions}>
            <Button label="Se connecter" onPress={() => router.push("/auth")} />
            <Button label="Suivre une commande" variant="outline" onPress={() => router.push("/tracking")} />
          </View>
        </Card>
      </ScrollView>
    );
  }

  if (!orders) {
    return <Loader label="Chargement des commandes…" />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.page}
      refreshControl={
        <RefreshControl refreshing={refreshing} tintColor={colors.rose} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>Mes commandes</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Suivez vos recharges et cartes cadeaux en temps réel.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/tracking")}
          style={({ pressed }) => [
            styles.trackBtn,
            { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Ionicons name="search" size={14} color={colors.text} />
          <Text style={[styles.trackBtnText, { color: colors.text }]}>Suivre</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: `${colors.red}14`, borderColor: `${colors.red}33` }]}>
          <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
        </View>
      ) : null}

      {orders.length === 0 ? (
        <Card style={styles.emptyCard}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1 }]}>
            <Ionicons name="receipt-outline" size={24} color={colors.muted} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Aucune commande</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Vos recharges apparaîtront ici dès votre premier achat.
          </Text>
          <View style={styles.emptyActions}>
            <Button label="Voir la boutique" onPress={() => router.push("/")} />
            <Button label="Suivre une commande" variant="outline" onPress={() => router.push("/tracking")} />
          </View>
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {orders.map((order) => (
            <Link
              key={order.id}
              href={{ pathname: "/order/[id]", params: { id: order.id } }}
              asChild
              style={[styles.linkOrder,{backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border}]}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: pressed ? colors.rose : colors.border,
                  },
                ]}
              >
                <View style={styles.cardMain}>
                  <View style={styles.refRow}>
                    <Text style={[styles.reference, { color: colors.muted }]} numberOfLines={1}>
                      {order.reference}
                    </Text>
                    <StatusBadge status={order.status} />
                  </View>
                  <Text style={[styles.itemsTitle, { color: colors.text }]} numberOfLines={1}>
                    {order.items
                      .map((item) => `${item.productName} - ${item.gameName}`)
                      .join(", ") || "Commande"}
                  </Text>
                  <Text style={[styles.date, { color: colors.muted }]} numberOfLines={1}>
                    {formatDate(order.createdAt)} · {order.items.length} article
                    {order.items.length > 1 ? "s" : ""}
                  </Text>
                </View>

                <View style={styles.cardRight}>
                  <Text style={[styles.total, { color: colors.text }]}>{formatAr(order.totalAr)}</Text>
                  <View style={styles.detailsRow}>
                    <Text style={[styles.detailsText, { color: colors.muted }]}>Détails</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.muted} />
                  </View>
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    padding: 16,
    paddingBottom: 120,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
  },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  trackBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 18,
    gap: 8,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    maxWidth: 280,
  },
  emptyActions: {
    marginTop: 8,
    width: "100%",
    gap: 10,
  },
  linkOrder: {
    display:"flex",
    flexDirection:"row",
    alignItems:"center",
    gap: 4,
    borderRadius: 12,
    padding: 12,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  refRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
    flexWrap: "wrap",
  },
  reference: {
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  itemsTitle: {
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20,
    marginTop: 2,
  },
  date: {
    fontSize: 11,
    marginTop: 4,
  },
  cardRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 6,
    marginLeft: 8,
    flexShrink: 0,
  },
  total: {
    fontSize: 14,
    fontWeight: "900",
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  detailsText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
