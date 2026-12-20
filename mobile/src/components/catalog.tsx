import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Badge } from "@/components/ui";
import { formatAr } from "@/lib/format";
import { gameImage } from "@/lib/game-image";
import { gameGradient } from "@/lib/game-visual";
import { isGameUnavailable } from "@/lib/unavailable-games";
import { palette, useTheme } from "@/lib/theme";
import type { Game, Product } from "@/types/catalog";
import {
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/types/orders";

const STATUS_TONE: Record<
  OrderStatus,
  "default" | "success" | "warning" | "danger" | "muted"
> = {
  pending: "warning",
  processing: "default",
  delivered: "success",
  rejected: "warning",
  refunded: "danger",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge label={ORDER_STATUS_LABELS[status]} tone={STATUS_TONE[status]} />;
}

export function GameCard({
  game,
  products = [],
  style,
}: {
  game: Game;
  products?: Product[];
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const gradient = gameGradient(game);
  const source = gameImage(game);
  const unavailable = isGameUnavailable(game, products);

  return (
    <Pressable
      disabled={unavailable}
      onPress={() => {
        if (!unavailable) {
          router.push({ pathname: "/game/[slug]", params: { slug: game.slug } });
        }
      }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: unavailable ? 0.55 : pressed ? 0.9 : 1,
        },
        style,
      ]}
    >
      <View style={styles.thumbWrap}>
        {source ? (
          <Image
            source={source}
            style={[styles.thumbImage, unavailable && { opacity: 0.6 }]}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[...gradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.thumb, unavailable && { opacity: 0.6 }]}
          >
            <Text style={styles.thumbText}>{game.initials}</Text>
          </LinearGradient>
        )}
        <LinearGradient
          colors={["transparent", palette.overlay.medium]}
          style={StyleSheet.absoluteFill}
        />
        {unavailable ? (
          <View style={[styles.popularBadge, { backgroundColor: palette.overlay.strong }]}>
            <Text style={[styles.popularBadgeText, { color: palette.brand.onSolid }]}>Indisponible</Text>
          </View>
        ) : game.popular ? (
          <View style={styles.popularBadge}>
            <Text style={[styles.popularBadgeText, { color: colors.rose }]}>
              Populaire
            </Text>
          </View>
        ) : null}
        {!unavailable ? (
          <View style={styles.deliveryBadge}>
            <Ionicons name="time" size={10} color="#FFFFFF" />
            <Text style={styles.deliveryBadgeText}>{game.deliveryMinutes} min</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTitleRow}>
          <View style={styles.cardTitleText}>
            <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
              {game.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.publisher, { color: colors.muted }]}
            >
              {game.publisher}
            </Text>
          </View>
          {!unavailable ? (
            <Ionicons name="chevron-forward" size={15} color={colors.muted} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function GameRow({ game }: { game: Game }) {
  const { colors } = useTheme();
  const gradient = gameGradient(game);
  const source = gameImage(game);

  return (
    <Link href={{ pathname: "/game/[slug]", params: { slug: game.slug } }} asChild>
      <Pressable
        style={({ pressed }) => [
          styles.row,
          { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        {source ? (
          <Image source={source} style={styles.rowThumb} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={[...gradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.rowThumb}
          >
            <Text style={styles.rowThumbText}>{game.initials}</Text>
          </LinearGradient>
        )}
        <View style={styles.rowBody}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {game.name}
          </Text>
          <Text style={[styles.publisher, { color: colors.muted }]}>
            {game.publisher} · livraison ~{game.deliveryMinutes} min
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>
    </Link>
  );
}

export function ProductRow({
  name,
  subtitle,
  priceAr,
  oldPriceAr,
  badge,
  selected,
  onPress,
}: {
  name: string;
  subtitle?: string;
  priceAr: number;
  oldPriceAr?: number;
  badge?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        styles.product,
        {
          borderColor: selected ? colors.rose : colors.border,
          backgroundColor: selected ? colors.roseSoft : colors.surface,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.productName, { color: colors.text }]}>{name}</Text>
        {subtitle ? (
          <Text style={[styles.productAmount, { color: colors.muted }]}>{subtitle}</Text>
        ) : null}
        {badge ? <Badge label={badge} tone="warning" style={{ marginTop: 6 }} /> : null}
      </View>
      <View style={{ alignItems: "flex-end", gap: 2 }}>
        {oldPriceAr ? (
          <Text style={[styles.oldPrice, { color: colors.muted }]}>
            {formatAr(oldPriceAr)}
          </Text>
        ) : null}
        <Text style={[styles.price, { color: colors.rose }]}>{formatAr(priceAr)}</Text>
      </View>
      <View
        style={[
          styles.check,
          {
            borderColor: selected ? colors.rose : colors.border,
            backgroundColor: selected ? colors.rose : "transparent",
          },
        ]}
      >
        {selected ? <Ionicons name="checkmark" size={13} color={colors.onRose} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  thumbWrap: {
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
  },
  thumb: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbText: {
    color: palette.brand.onSolid,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  popularBadge: {
    position: "absolute",
    left: 8,
    top: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  popularBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  deliveryBadge: {
    position: "absolute",
    left: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  deliveryBadgeText: {
    color: palette.brand.onSolid,
    fontSize: 10,
    fontWeight: "600",
  },
  cardBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 1,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  cardTitleText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
  },
  publisher: {
    fontSize: 11,
  },
  from: {
    marginTop: 5,
    fontSize: 11,
  },
  fromPrice: {
    fontSize: 14,
    fontWeight: "800",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  rowThumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  rowThumbText: {
    color: palette.brand.onSolid,
    fontSize: 16,
    fontWeight: "900",
  },
  rowBody: {
    flex: 1,
  },
  product: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  productName: {
    fontSize: 14,
    fontWeight: "700",
  },
  productAmount: {
    fontSize: 12,
    marginTop: 1,
  },
  oldPrice: {
    fontSize: 11,
    textDecorationLine: "line-through",
  },
  price: {
    fontSize: 15,
    fontWeight: "800",
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
