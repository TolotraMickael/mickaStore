import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Button, EmptyState, SectionTitle } from "@/components/ui";
import { formatAr } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { useCartStore } from "@/store/cart";

export default function CartScreen() {
  const { colors } = useTheme();
  const lines = useCartStore((state) => state.lines);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const total = useCartStore((state) => state.total());

  if (lines.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState
          icon="cart-outline"
          title="Votre panier est vide"
          message="Ajoutez une recharge ou une carte cadeau pour continuer."
          action={<Button label="Voir la boutique" onPress={() => router.push("/")} />}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.container}>
        <SectionTitle
          title={`${lines.length} article${lines.length > 1 ? "s" : ""}`}
          action={
            <Pressable onPress={clear} hitSlop={8}>
              <Text style={[styles.clear, { color: colors.red }]}>Vider</Text>
            </Pressable>
          }
        />

        {lines.map((line) => (
          <View
            key={line.key}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.gameName, { color: colors.muted }]}>
                  {line.gameName}
                </Text>
                <Text style={[styles.productName, { color: colors.text }]}>
                  {line.productName}
                </Text>
                {Object.entries(line.fields)
                  .filter(([, value]) => value)
                  .map(([key, value]) => (
                    <Text key={key} style={[styles.fields, { color: colors.muted }]}>
                      {key} : {value}
                    </Text>
                  ))}
              </View>
              <Pressable onPress={() => remove(line.key)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={colors.red} />
              </Pressable>
            </View>

            <View style={styles.cardBottom}>
              <View style={styles.qtyRow}>
                <Pressable
                  onPress={() => setQuantity(line.key, line.quantity - 1)}
                  style={[styles.qtyButton, { borderColor: colors.border }]}
                >
                  <Ionicons name="remove" size={15} color={colors.text} />
                </Pressable>
                <Text style={[styles.qtyValue, { color: colors.text }]}>
                  {line.quantity}
                </Text>
                <Pressable
                  onPress={() => setQuantity(line.key, line.quantity + 1)}
                  style={[styles.qtyButton, { borderColor: colors.border }]}
                >
                  <Ionicons name="add" size={15} color={colors.text} />
                </Pressable>
              </View>
              <Text style={[styles.linePrice, { color: colors.text }]}>
                {formatAr(line.priceAr * line.quantity)}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Total</Text>
          <Text style={[styles.footerValue, { color: colors.text }]}>
            {formatAr(total)}
          </Text>
        </View>
        <Button
          label="Passer au paiement"
          icon="lock-closed"
          onPress={() => router.push("/checkout")}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 24,
  },
  clear: {
    fontSize: 12,
    fontWeight: "700",
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  gameName: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  productName: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  fields: {
    fontSize: 11,
    marginTop: 2,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qtyButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: {
    fontSize: 14,
    fontWeight: "700",
    minWidth: 20,
    textAlign: "center",
  },
  linePrice: {
    fontSize: 15,
    fontWeight: "800",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerLabel: {
    fontSize: 11,
  },
  footerValue: {
    fontSize: 18,
    fontWeight: "900",
  },
});
