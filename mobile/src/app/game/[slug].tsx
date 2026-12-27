import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ProductRow } from "@/components/catalog";
import { Badge, Button, InfoBanner, Loader, SectionTitle } from "@/components/ui";
import { fetchGame, fetchProducts } from "@/lib/catalog-api";
import { useDialogStore } from "@/lib/dialog";
import { fieldLabel, fieldPlaceholder, validateFields } from "@/lib/fields";
import { formatAr } from "@/lib/format";
import { gameBackground, gameImage } from "@/lib/game-image";
import { gameGradient } from "@/lib/game-visual";
import { playerVerifyConfigured, verifyPlayerAccount } from "@/lib/player-verify";
import { isGameUnavailable } from "@/lib/unavailable-games";
import { useVerifyFF } from "@/lib/use-verify-ff";
import { useVerifyPubg } from "@/lib/use-verify-pubg";
import { palette, useTheme } from "@/lib/theme";
import { useCartStore } from "@/store/cart";
import type { Game, Product } from "@/types/catalog";

export default function GameScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
  const addToCart = useCartStore((state) => state.add);

  const [game, setGame] = useState<Game | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [verifyStatus, setVerifyStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [verifyMessage, setVerifyMessage] = useState("");
  const ffVerify = useVerifyFF();
  const pubgVerify = useVerifyPubg();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      const nextGame = await fetchGame(slug);
      if (cancelled) return;
      if (!nextGame) {
        setLoading(false);
        return;
      }
      const nextProducts = await fetchProducts(nextGame.id);
      if (cancelled) return;
      setGame(nextGame);
      setProducts(nextProducts);
      setValues(Object.fromEntries(nextGame.fields.map((field) => [field.key, ""])));
      const preferred = nextProducts.find((product) => product.popular) ?? nextProducts[0];
      setSelectedId(preferred?.id ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const selected = useMemo(
    () => products.find((product) => product.id === selectedId) ?? null,
    [products, selectedId],
  );

  if (loading) {
    return <Loader label="Chargement de l'offre…" />;
  }

  if (!game) {
    return (
      <View style={styles.center}>
        <Text style={[styles.centerText, { color: colors.muted }]}>
          Cette offre est introuvable.
        </Text>
        <Button label="Retour à la boutique" variant="outline" onPress={() => router.back()} />
      </View>
    );
  }

  if (isGameUnavailable(game, products)) {
    return (
      <View style={styles.center}>
        <Text style={[styles.centerText, { color: colors.muted }]}>
          Cette offre est indisponible à l&apos;achat pour le moment.
        </Text>
        <Button label="Retour à la boutique" variant="outline" onPress={() => router.back()} />
      </View>
    );
  }

  const gradient = gameGradient(game);
  const isGiftCard = game.category === "giftcard";
  const background = gameBackground(game);
  const thumbnail = gameImage(game);

  const playerIdValue = (values.playerId ?? "").trim();
  const isFreeFire = game.id === "freefire";
  const isPubg = game.id === "pubg";
  const canVerify = isPubg ? playerIdValue.length >= 6 : playerIdValue.length >= 4;

  const handleVerify = async () => {
    if (!canVerify) {
      if (isFreeFire) {
        await ffVerify.verify(playerIdValue);
      } else if (isPubg) {
        await pubgVerify.verify(playerIdValue);
      } else {
        setVerifyStatus("error");
        setVerifyMessage("Renseignez d'abord l'ID joueur.");
      }
      return;
    }
    if (isFreeFire) {
      await ffVerify.verify(playerIdValue);
      return;
    }
    if (isPubg) {
      await pubgVerify.verify(playerIdValue);
      return;
    }
    setVerifyStatus("loading");
    setVerifyMessage("Vérification du compte en cours...");
    const result = await verifyPlayerAccount({
      gameId: game.id,
      playerId: playerIdValue,
      zoneId: values.zoneId,
      serverId: values.serverId,
    });
    if (result.ok) {
      setVerifyStatus("ok");
      setVerifyMessage(result.nickname ? `Compte trouvé : ${result.nickname}` : (result.message || "Compte vérifié."));
    } else {
      setVerifyStatus("error");
      setVerifyMessage(result.message || "Impossible de vérifier cet ID.");
    }
  };

  const onAdd = () => {
    const showDialog = useDialogStore.getState().show;
    if (!selected) {
      showDialog({
        title: "Choisissez une offre",
        description: "Sélectionnez un pack avant d'ajouter au panier.",
        confirmLabel: "OK",
        cancelLabel: "Fermer",
      });
      return;
    }
    const error = validateFields(game.fields, values);
    if (error) {
      showDialog({
        title: "Champ requis",
        description: error,
        confirmLabel: "OK",
        cancelLabel: "Fermer",
      });
      return;
    }
    if (game.id === "freefire" && ffVerify.state.status === "not_found") {
      showDialog({
        title: "UID introuvable",
        description: "Vérifiez l'UID Free Fire avant de continuer.",
        confirmLabel: "OK",
        cancelLabel: "Fermer",
        destructive: true,
      });
      return;
    }
    if (game.id === "pubg" && pubgVerify.state.status === "not_found") {
      showDialog({
        title: "ID introuvable",
        description: "Vérifiez l'ID PUBG avant de continuer.",
        confirmLabel: "OK",
        cancelLabel: "Fermer",
        destructive: true,
      });
      return;
    }
    addToCart(
      {
        gameId: game.id,
        gameName: game.name,
        productId: selected.id,
        productName: selected.name,
        priceAr: selected.priceAr,
        fields: { ...values },
      },
      quantity,
    );
    router.push("/cart");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.hero}>
          {background ? (
            <Image
              source={background}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : (
            <LinearGradient
              colors={[...gradient]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}
          <LinearGradient
            colors={[palette.overlay.medium, palette.overlay.strong]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              {thumbnail ? (
                <Image source={thumbnail} style={styles.heroBadgeImage} resizeMode="cover" />
              ) : (
                <Text style={styles.heroBadgeText}>{game.initials}</Text>
              )}
            </View>
            <View style={styles.instantBadge}>
              <Ionicons name="flash" size={11} color={colors.rose} />
              <Text style={[styles.instantBadgeText, { color: colors.rose }]}>
                Instantané
              </Text>
            </View>
          </View>

          <Text style={styles.heroName}>{game.name}</Text>
          <Text style={styles.heroPublisher}>{game.publisher}</Text>
          <View style={styles.heroMeta}>
            <View style={styles.heroChip}>
              <Ionicons name="time" size={12} color={palette.brand.onSolid} />
              <Text style={styles.heroChipText}>{game.deliveryMinutes} min</Text>
            </View>
            <View style={styles.heroChip}>
              <Ionicons name="shield-checkmark" size={12} color={palette.brand.onSolid} />
              <Text style={styles.heroChipText}>Paiement sécurisé</Text>
            </View>
          </View>
        </View>

        {isGiftCard ? (
          <InfoBanner
            tone="info"
            text="Vous recevrez le code de la carte cadeau par notification après validation du paiement."
          />
        ) : null}

        {game.fields.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle title="Votre compte de jeu" />
            {game.fields.map((field) => (
              <View key={field.key} style={styles.field}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {fieldLabel(field)}
                  {field.required ? <Text style={{ color: colors.rose }}> *</Text> : null}
                </Text>
                <TextInput
                  value={values[field.key] ?? ""}
                  onChangeText={(text) => {
                    setValues((current) => ({ ...current, [field.key]: text }));
                    if (field.key === "playerId" || field.key === "zoneId" || field.key === "serverId") {
                      setVerifyStatus("idle");
                      setVerifyMessage("");
                    }
                  }}
                  placeholder={fieldPlaceholder(field)}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>
            ))}
            {game.fields.some((field) => field.key === "playerId") ? (
              <View style={{ gap: 8, marginTop: 4 }}>
                <Pressable
                  onPress={() => void handleVerify()}
                  disabled={
                    isFreeFire
                      ? ffVerify.state.status === "loading"
                      : isPubg
                        ? pubgVerify.state.status === "loading"
                        : verifyStatus === "loading"
                  }
                  style={({ pressed }) => [
                    styles.verifyButton,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceAlt,
                      opacity:
                        pressed ||
                        (isFreeFire
                          ? ffVerify.state.status === "loading"
                          : isPubg
                            ? pubgVerify.state.status === "loading"
                            : verifyStatus === "loading")
                          ? 0.75
                          : 1,
                    },
                  ]}
                >
                  {isFreeFire ? (
                    ffVerify.state.status === "loading" ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <Ionicons
                        name={
                          ffVerify.state.status === "success"
                            ? "checkmark-circle"
                            : ffVerify.state.status === "not_found"
                              ? "close-circle"
                              : ffVerify.state.status === "fallback"
                                ? "warning"
                                : "shield-checkmark-outline"
                        }
                        size={18}
                        color={
                          ffVerify.state.status === "success"
                            ? colors.green
                            : ffVerify.state.status === "not_found"
                              ? colors.red
                              : ffVerify.state.status === "fallback"
                                ? palette.brand.amber
                                : colors.text
                        }
                      />
                    )
                  ) : isPubg ? (
                    pubgVerify.state.status === "loading" ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <Ionicons
                        name={
                          pubgVerify.state.status === "success"
                            ? "checkmark-circle"
                            : pubgVerify.state.status === "not_found"
                              ? "close-circle"
                              : pubgVerify.state.status === "fallback"
                                ? "warning"
                                : "shield-checkmark-outline"
                        }
                        size={18}
                        color={
                          pubgVerify.state.status === "success"
                            ? colors.green
                            : pubgVerify.state.status === "not_found"
                              ? colors.red
                              : pubgVerify.state.status === "fallback"
                                ? palette.brand.amber
                                : colors.text
                        }
                      />
                    )
                  ) : verifyStatus === "loading" ? (
                    <ActivityIndicator size="small" color={colors.text} />
                  ) : (
                    <Ionicons
                      name={verifyStatus === "ok" ? "checkmark-circle" : verifyStatus === "error" ? "close-circle" : "shield-checkmark-outline"}
                      size={18}
                      color={verifyStatus === "ok" ? colors.green : verifyStatus === "error" ? colors.red : colors.text}
                    />
                  )}
                  <Text style={[styles.verifyButtonText, { color: colors.text }]}>Vérifier l&apos;ID joueur</Text>
                </Pressable>
                {isFreeFire ? (
                  <>
                    {ffVerify.state.status === "success" ? (
                      <Text style={{ fontSize: 12, color: colors.green }}>Pseudo : {ffVerify.state.nickname}</Text>
                    ) : null}
                    {ffVerify.state.status === "not_found" ? (
                      <Text style={{ fontSize: 12, color: colors.red }}>{ffVerify.state.error}</Text>
                    ) : null}
                    {ffVerify.state.status === "fallback" ? (
                      <Text style={{ fontSize: 12, color: palette.brand.amber }}>{ffVerify.state.error}</Text>
                    ) : null}
                  </>
                ) : isPubg ? (
                  <>
                    {pubgVerify.state.status === "success" ? (
                      <Text style={{ fontSize: 12, color: colors.green }}>Pseudo : {pubgVerify.state.nickname}</Text>
                    ) : null}
                    {pubgVerify.state.status === "not_found" ? (
                      <Text style={{ fontSize: 12, color: colors.red }}>{pubgVerify.state.error}</Text>
                    ) : null}
                    {pubgVerify.state.status === "fallback" ? (
                      <Text style={{ fontSize: 12, color: palette.brand.amber }}>{pubgVerify.state.error}</Text>
                    ) : null}
                  </>
                ) : verifyMessage ? (
                  <Text style={{ fontSize: 12, color: verifyStatus === "ok" ? colors.green : verifyStatus === "error" ? colors.red : colors.muted }}>
                    {verifyMessage}
                  </Text>
                ) : null}
                {!isFreeFire && !isPubg && !playerVerifyConfigured() ? (
                  <Text style={{ fontSize: 11, color: colors.muted }}>
                    Vérification automatique en attente de configuration serveur. L&apos;ID saisi sera utilisé pour la commande.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionTitle
            title={isGiftCard ? "Montant de la carte" : "Choisissez votre recharge"}
            action={<Badge label={`${products.length} offres`} tone="muted" />}
          />
          {products.map((product) => (
            <ProductRow
              key={product.id}
              name={product.name}
              subtitle={product.popular ? "Le plus vendu" : "Livraison rapide"}
              priceAr={product.priceAr}
              oldPriceAr={product.oldPriceAr}
              badge={product.badge}
              selected={product.id === selectedId}
              onPress={() => setSelectedId(product.id)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <SectionTitle title="Quantité" />
          <View style={styles.qtyRow}>
            <Pressable
              onPress={() => setQuantity((value) => Math.max(1, value - 1))}
              style={[styles.qtyButton, { borderColor: colors.border }]}
            >
              <Ionicons name="remove" size={18} color={colors.text} />
            </Pressable>
            <Text style={[styles.qtyValue, { color: colors.text }]}>{quantity}</Text>
            <Pressable
              onPress={() => setQuantity((value) => Math.min(10, value + 1))}
              style={[styles.qtyButton, { borderColor: colors.border }]}
            >
              <Ionicons name="add" size={18} color={colors.text} />
            </Pressable>
            <Text style={[styles.qtyTotal, { color: colors.muted }]}>
              Total {formatAr((selected?.priceAr ?? 0) * quantity)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.footerLabel, { color: colors.muted }]}>Total à payer</Text>
          <Text style={[styles.footerValue, { color: colors.text }]}>
            {formatAr((selected?.priceAr ?? 0) * quantity)}
          </Text>
        </View>
        <Button label="Ajouter au panier" icon="cart" onPress={onAdd} style={{ flex: 1 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
  },
  centerText: {
    fontSize: 14,
  },
  container: {
    padding: 16,
    paddingBottom: 24,
    gap: 20,
  },
  hero: {
    borderRadius: 20,
    padding: 20,
    gap: 4,
    overflow: "hidden",
    backgroundColor: palette.dark.bg.page,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  heroBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: palette.overlay.soft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  heroBadgeImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  heroBadgeText: {
    color: palette.brand.onSolid,
    fontSize: 20,
    fontWeight: "900",
  },
  instantBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: palette.brand.onSolid,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  instantBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  heroName: {
    color: palette.brand.onSolid,
    fontSize: 24,
    fontWeight: "900",
  },
  heroPublisher: {
    color: palette.brand.onSolid,
    fontSize: 13,
  },
  heroMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: palette.overlay.soft,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  heroChipText: {
    color: palette.brand.onSolid,
    fontSize: 11,
    fontWeight: "600",
  },
  section: {
    gap: 2,
  },
  field: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  qtyButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: "800",
    minWidth: 24,
    textAlign: "center",
  },
  qtyTotal: {
    fontSize: 13,
    marginLeft: "auto",
  },
  verifyButton: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  verifyButtonText: { fontSize: 14, fontWeight: "700" },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: 24,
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
