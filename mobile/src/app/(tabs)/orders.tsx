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
import { Button, EmptyState, Loader } from "@/components/ui";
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

  if (status !== "authenticated" && status !== "demo") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState
          icon="receipt-outline"
          title="Vos commandes"
          message="Connectez-vous pour retrouver vos recharges et leur statut."
          action={<Button label="Se connecter" onPress={() => router.push("/auth")} />}
        />
      </View>
    );
  }

  if (!orders) {
    return <Loader label="Chargement des commandes…" />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={orders.length === 0 ? styles.emptyContainer : styles.container}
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
      {error ? (
        <Text style={[styles.error, { color: colors.red }]}>{error}</Text>
      ) : null}

      {orders.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="Aucune commande"
          message="Vos recharges apparaîtront ici dès votre premier achat."
          action={<Button label="Voir la boutique" onPress={() => router.push("/")} />}
        />
      ) : (
        <>
          {orders.map((order) => (
            <Link
              key={order.id}
              href={{ pathname: "/order/[id]", params: { id: order.id } }}
              asChild
            >
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.cardTop}>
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

                <View style={styles.items}>
                  {order.items.map((item) => (
                    <Text
                      key={`${item.productId}-${item.productName}`}
                      numberOfLines={1}
                      style={[styles.item, { color: colors.muted }]}
                    >
                      {item.quantity}× {item.gameName} — {item.productName}
                    </Text>
                  ))}
                </View>

                <View style={styles.cardBottom}>
                  <Text style={[styles.total, { color: colors.text }]}>
                    {formatAr(order.totalAr)}
                  </Text>
                  {order.status === "pending" || order.status === "processing" ? (
                    <View style={styles.continue}>
                      <Text style={[styles.continueText, { color: colors.rose }]}>
                        Suivre le paiement
                      </Text>
                      <Ionicons name="chevron-forward" size={14} color={colors.rose} />
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                  )}
                </View>
              </Pressable>
            </Link>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  error: {
    fontSize: 12,
    marginBottom: 10,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  reference: {
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  date: {
    fontSize: 11,
    marginTop: 2,
  },
  items: {
    gap: 2,
  },
  item: {
    fontSize: 12,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#00000022",
    paddingTop: 10,
  },
  total: {
    fontSize: 16,
    fontWeight: "900",
  },
  continue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  continueText: {
    fontSize: 12,
    fontWeight: "700",
  },
});
