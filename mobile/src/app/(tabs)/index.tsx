import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { GameCard } from "@/components/catalog";
import { Badge, InfoBanner, Loader } from "@/components/ui";
import { fetchGames, fetchGiftCards, fetchProducts } from "@/lib/catalog-api";
import { formatAr } from "@/lib/format";
import { gameBackground, gameImage, operatorImage } from "@/lib/game-image";
import { isGameUnavailable } from "@/lib/unavailable-games";
import { gradients, palette, useTheme } from "@/lib/theme";
import {
  deliveryHoursLabel,
  getEnabledPaymentOperators,
} from "@/lib/store-settings-api";
import { useStoreSettingsStore } from "@/store/settings";
import type { Game, Product } from "@/types/catalog";

type Tab = "topup" | "giftcards";

const HERO_ROTATION_MS = 6000;

const HERO_OFFERS = [
  {
    id: "freefire",
    slug: "free-fire",
    title: "Vos diamants Free Fire, livrés en quelques minutes.",
    subtitle: "Recharge rapide et sécurisée pour Free Fire. Paiement Mvola, Airtel Money ou Orange Money.",
    productName: "110 diamants",
    productBadge: "-12%",
    playerLabel: "ID joueur",
    playerValue: "284 917 553",
    priceAr: 11000,
  },
  {
    id: "mlbb",
    slug: "mobile-legends",
    title: "Vos diamants Mobile Legends, livrés en quelques minutes.",
    subtitle: "Rechargez vos diamants Mobile Legends en toute simplicité, avec paiement mobile money.",
    productName: "86 diamants",
    productBadge: "-10%",
    playerLabel: "User ID (Zone)",
    playerValue: "49102841 (2015)",
    priceAr: 8500,
  },
  {
    id: "pubg",
    slug: "pubg-mobile",
    title: "Vos UC PUBG Mobile, livrés en quelques minutes.",
    subtitle: "Préparez votre prochaine partie avec une recharge PUBG Mobile rapide et sécurisée.",
    productName: "60 UC",
    productBadge: "-8%",
    playerLabel: "Player ID",
    playerValue: "5192048371",
    priceAr: 4900,
  },
  {
    id: "bloodstrike",
    slug: "blood-strike",
    title: "Vos Golds Blood Strike, livrés en quelques minutes.",
    subtitle: "Recharge Blood Strike rapide, avec paiement sécurisé et livraison en quelques minutes.",
    productName: "100 Gold",
    productBadge: undefined as string | undefined,
    playerLabel: "ID joueur",
    playerValue: "739104829",
    priceAr: 5500,
  },
] as const;

const STEPS = [
  {
    icon: "game-controller-outline",
    title: "Choisissez votre jeu",
    text: "Sélectionnez un jeu ou une carte cadeau et le montant souhaité.",
  },
  {
    icon: "card-outline",
    title: "Renseignez votre ID",
    text: "Indiquez votre identifiant joueur (et la zone si nécessaire), puis payez par mobile money.",
  },
  {
    icon: "cube-outline",
    title: "Recevez votre recharge",
    text: "Notre équipe traite la commande et vous notifie dès la livraison.",
  },
] as const;

const FAQ = [
  {
    question: "Faut-il créer un compte pour commander ?",
    answer:
      "Non. Vous pouvez commander et suivre votre commande avec votre numéro de téléphone. Un compte vous permet cependant de retrouver votre historique et de recharger votre portefeuille.",
  },
  {
    question: "Combien de temps prend la livraison ?",
    answer:
      "La plupart des commandes sont livrées en 5 à 15 minutes pendant les heures d'ouverture.",
  },
  {
    question: "Que faire si je me trompe d'ID joueur ?",
    answer:
      "Contactez immédiatement le support avant la livraison. Une fois la recharge effectuée, elle ne peut plus être annulée.",
  },
  {
    question: "Puis-je être remboursé ?",
    answer:
      "Oui, si la commande ne peut pas être livrée, le montant est remboursé sur votre portefeuille MickaStore.",
  },
] as const;

function minPriceFor(products: Product[], gameId: string): number | undefined {
  const prices = products
    .filter((product) => product.gameId === gameId)
    .map((product) => product.priceAr);
  return prices.length ? Math.min(...prices) : undefined;
}

export default function ShopScreen() {
  const { colors } = useTheme();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const settings = useStoreSettingsStore((state) => state.settings);
  const [games, setGames] = useState<Game[] | null>(null);
  const [giftCards, setGiftCards] = useState<Game[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>(tabParam === "giftcards" ? "giftcards" : "topup");
  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  const [refreshing, setRefreshing] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const heroTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const heroScrollRef = useRef<ScrollViewInstance>(null);
  const { width: screenWidth } = useWindowDimensions();
  const heroCardWidth = Math.min(screenWidth - 32, 420);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const catalogueY = useRef(0);

  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    if (tabParam === "giftcards" || tabParam === "topup") {
      setTab(tabParam);
    }
  }
  useEffect(() => {
    if (tabParam === "giftcards" || tabParam === "topup") {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          y: Math.max(catalogueY.current - 4, 0),
          animated: true,
        });
      });
    }

    
  }, [tabParam]);

  useEffect(() => {
    heroTimer.current = setInterval(() => {
      setHeroIndex((i) => {
        const next = (i + 1) % HERO_OFFERS.length;
        heroScrollRef.current?.scrollTo({ x: next * (heroCardWidth + 12), animated: true });
        return next;
      });
    }, HERO_ROTATION_MS);
    return () => {
      if (heroTimer.current) clearInterval(heroTimer.current);
    };
  }, [heroCardWidth]);

  const load = useCallback(async () => {
    const [nextGames, nextGiftCards, nextProducts] = await Promise.all([
      fetchGames(),
      fetchGiftCards(),
      fetchProducts(),
    ]);
    setGames(nextGames);
    setGiftCards(nextGiftCards);
    setProducts(nextProducts);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const filteredGames = useMemo(() => {
    const source = tab === "topup" ? (games ?? []) : giftCards;
    const term = search.trim().toLowerCase();
    const base = term
      ? source.filter(
          (game) =>
            game.name.toLowerCase().includes(term) ||
            game.publisher.toLowerCase().includes(term),
        )
      : source;
    if (tab !== "topup") return base;
    const availablePriority = (id: string) => {
      if (id === "pubg") return 0;
      if (id === "freefire") return 1;
      return 2;
    };
    return [...base].sort((a, b) => {
      const au = isGameUnavailable(a, products) ? 1 : 0;
      const bu = isGameUnavailable(b, products) ? 1 : 0;
      if (au !== bu) return au - bu;
      const ap = availablePriority(a.id);
      const bp = availablePriority(b.id);
      if (ap !== bp) return ap - bp;
      return (a.order ?? 999) - (b.order ?? 999);
    });
  }, [giftCards, games, products, search, tab]);

  const sortedAvailable = (list: Game[] | null) => {
    const arr = list ?? [];
    const availablePriority = (id: string) => {
      if (id === "pubg") return 0;
      if (id === "freefire") return 1;
      return 2;
    };
    return [...arr].sort((a, b) => {
      const au = isGameUnavailable(a, products) ? 1 : 0;
      const bu = isGameUnavailable(b, products) ? 1 : 0;
      if (au !== bu) return au - bu;
      const ap = availablePriority(a.id);
      const bp = availablePriority(b.id);
      if (ap !== bp) return ap - bp;
      return (a.order ?? 999) - (b.order ?? 999);
    });
  };

  const heroOffers = useMemo(
    () =>
      HERO_OFFERS.filter((o) => {
        const game = (games ?? []).find(
          (item) => item.id === o.id || item.slug === o.slug,
        );
        return game ? !isGameUnavailable(game, products) : false;
      }).sort((a, b) => {
        const ap = a.id === "pubg" ? 0 : a.id === "freefire" ? 1 : 2;
        const bp = b.id === "pubg" ? 0 : b.id === "freefire" ? 1 : 2;
        if (ap !== bp) return ap - bp;
        return 0;
      }),
    [games, products],
  );

  const featuredFromSorted = sortedAvailable(games).find((g) => !isGameUnavailable(g, products)) ?? (games ?? [])[0];
  const featured = featuredFromSorted;
  const featuredProduct =
    products.find(
      (product) => product.gameId === featured?.id && product.popular,
    ) ?? products.find((product) => product.gameId === featured?.id);
  const featuredImage = featured ? gameBackground(featured) ?? gameImage(featured) : null;

  const goCatalogue = (nextTab: Tab) => {
    setTab(nextTab);
    scrollRef.current?.scrollTo({
      y: Math.max(catalogueY.current - 4, 0),
      animated: true,
    });
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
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
      {settings.bannerEnabled && settings.bannerText.trim() ? (
        <InfoBanner tone="info" text={settings.bannerText} />
      ) : null}
      {settings.maintenance ? (
        <InfoBanner
          tone="warning"
          text="Boutique en maintenance : les nouvelles commandes peuvent être suspendues."
        />
      ) : null}

      {/* --- Hero marketing --- */}
      <LinearGradient
        colors={[`${colors.rose}14`, `${colors.purple}12`, `${colors.orange}0D`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={[styles.heroBadge, { backgroundColor: colors.roseSoft }]}>
          <Ionicons name="sparkles" size={12} color={colors.rose} />
          <Text style={[styles.heroBadgeText, { color: colors.rose }]}>
            Livraison de {deliveryHoursLabel(settings)}, 7j/7
          </Text>
        </View>

        <Text style={[styles.heroTitle, { color: colors.text }]} numberOfLines={3}>
          {(heroOffers[heroIndex] ?? HERO_OFFERS[0]).title}
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.muted }]} numberOfLines={3}>
          {(heroOffers[heroIndex] ?? HERO_OFFERS[0]).subtitle}
        </Text>

        <View style={styles.ctaRow}>
          <Pressable
            onPress={() => goCatalogue("topup")}
            style={({ pressed }) => [
              styles.ctaPrimary,
              { backgroundColor: colors.rose, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Ionicons name="flash" size={15} color={colors.onRose} />
            <Text style={[styles.ctaPrimaryText, { color: colors.onRose }]}>
              Recharger maintenant
            </Text>
          </Pressable>
          <Pressable
            onPress={() => goCatalogue("giftcards")}
            style={({ pressed }) => [
              styles.ctaSecondary,
              { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Ionicons name="gift-outline" size={15} color={colors.text} />
            <Text style={[styles.ctaSecondaryText, { color: colors.text }]}>
              Cartes cadeaux
            </Text>
          </Pressable>
        </View>

        <View style={styles.trustRow}>
          <TrustItem icon="shield-checkmark" label="Paiement sécurisé" color={colors.muted} />
          <TrustItem icon="time" label="Livraison rapide" color={colors.muted} />
          <TrustItem icon="checkmark-circle" label="Support 7j/7" color={colors.muted} />
        </View>

        <View style={[styles.stats, { borderTopColor: colors.border }]}>
          <Stat value={`${(games?.length ?? 12)}+`} label="jeux disponibles" />
          <Stat value="5 - 15 min" label="livraison moyenne" />
          <Stat value="3" label="opérateurs mobile money" />
        </View>

        <ScrollView
          ref={heroScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={heroCardWidth + 12}
          snapToAlignment="start"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 8, paddingRight: 4 }}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / (heroCardWidth + 12));
            setHeroIndex(Math.max(0, Math.min(idx, heroOffers.length - 1)));
          }}
          onTouchStart={() => {
            if (heroTimer.current) {
              clearInterval(heroTimer.current);
              heroTimer.current = null;
            }
          }}
          onTouchEnd={() => {
            if (!heroTimer.current) {
              heroTimer.current = setInterval(() => {
                setHeroIndex((i) => {
                  const next = (i + 1) % Math.max(heroOffers.length, 1);
                  heroScrollRef.current?.scrollTo({ x: next * (heroCardWidth + 12), animated: true });
                  return next;
                });
              }, HERO_ROTATION_MS);
            }
          }}
        >
          {heroOffers.map((offer, idx) => {
            const g = (games ?? []).find((x) => x.slug === offer.slug) ?? (games ?? []).find((x) => x.id === offer.id);
            const bg = g ? gameBackground(g) ?? gameImage(g) : null;
            const isUnavailable = g ? isGameUnavailable(g, products) : true;
            return (
              <Pressable
                key={offer.id}
                disabled={isUnavailable}
                onPress={() => g && !isUnavailable && router.push({ pathname: "/game/[slug]", params: { slug: g.slug } })}
                style={({ pressed }) => [
                  styles.preview,
                  {
                    width: heroCardWidth,
                    marginRight: idx < heroOffers.length - 1 ? 12 : 0,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: isUnavailable ? 0.55 : pressed ? 0.94 : 1,
                  },
                ]}
              >
                <View style={styles.previewMedia}>
                  {bg ? (
                    <Image source={bg} style={[styles.previewImage, isUnavailable && { opacity: 0.6 }]} resizeMode="cover" />
                  ) : (
                    <View style={{ flex: 1, backgroundColor: colors.purple, opacity: isUnavailable ? 0.6 : 1 }} />
                  )}
                  <LinearGradient
                    colors={[palette.overlay.soft, palette.overlay.strong]}
                    style={StyleSheet.absoluteFill}
                  />
                  {isUnavailable ? (
                    <View style={[styles.reduction, { backgroundColor: palette.overlay.strong, position: "absolute", top: 10, left: 10 }]}>
                      <Text style={styles.reductionText}>Indisponible</Text>
                    </View>
                  ) : null}
                  <View style={styles.previewCaption}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.previewGame} numberOfLines={1}>{g?.name ?? offer.slug}</Text>
                      <Text style={styles.previewProduct} numberOfLines={1}>{offer.productName}</Text>
                    </View>
                    {offer.productBadge && !isUnavailable ? (
                      <View style={[styles.reduction, { backgroundColor: colors.rose }]}>
                        <Text style={styles.reductionText}>{offer.productBadge}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <View style={styles.previewBody}>
                  <View style={[styles.previewRow, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.previewRowLabel, { color: colors.muted }]}>{offer.playerLabel}</Text>
                    <Text style={[styles.previewRowValue, { color: colors.text }]}>{offer.playerValue}</Text>
                  </View>
                  <View style={styles.previewTotalRow}>
                    <Text style={[styles.previewRowLabel, { color: colors.muted }]}>Total</Text>
                    <Text style={[styles.previewTotal, { color: colors.rose }]}>{formatAr(offer.priceAr)}</Text>
                  </View>
                  <View
                    style={[
                      styles.previewSecure,
                      { borderColor: colors.border, backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <Ionicons name="checkmark-circle" size={14} color={colors.rose} />
                    <Text style={[styles.previewSecureText, { color: colors.text }]}>
                      Paiement sécurisé
                    </Text>
                    {!isUnavailable ? <Ionicons name="arrow-forward" size={14} color={colors.rose} /> : null}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.heroDots}>
          {HERO_OFFERS.map((o, i) => (
            <Pressable
              key={o.id}
              onPress={() => {
                setHeroIndex(i);
                heroScrollRef.current?.scrollTo({ x: i * (heroCardWidth + 12), animated: true });
              }}
              style={[
                styles.heroDot,
                { backgroundColor: i === heroIndex ? colors.rose : colors.border },
              ]}
            />
          ))}
        </View>
      </LinearGradient>


      {/* --- Catalogue avec onglets --- */}
      <View
        style={styles.catalogue}
        onLayout={(event) => {
          catalogueY.current = event.nativeEvent.layout.y;
        }}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {tab === "topup" ? "Jeux populaires" : "Cartes cadeaux"}
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
          {tab === "topup"
            ? "Rechargez en quelques clics, sans créer de compte."
            : "Google Play, Steam, PlayStation et plus encore."}
        </Text>

        <View
          style={[
            styles.search,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={17} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher un jeu, une carte cadeau…"
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            autoCorrect={false}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.tabs}>
          <Pressable
            onPress={() => setTab("topup")}
            style={[
              styles.tab,
              {
                borderColor: tab === "topup" ? colors.rose : colors.border,
                backgroundColor: tab === "topup" ? colors.roseSoft : colors.surfaceAlt,
              },
            ]}
          >
            <Ionicons
              name="game-controller-outline"
              size={15}
              color={tab === "topup" ? colors.rose : colors.muted}
            />
            <Text
              style={[
                styles.tabText,
                { color: tab === "topup" ? colors.rose : colors.muted },
              ]}
            >
              Recharges par ID
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("giftcards")}
            style={[
              styles.tab,
              {
                borderColor: tab === "giftcards" ? colors.rose : colors.border,
                backgroundColor:
                  tab === "giftcards" ? colors.roseSoft : colors.surfaceAlt,
              },
            ]}
          >
            <Ionicons
              name="gift-outline"
              size={15}
              color={tab === "giftcards" ? colors.rose : colors.muted}
            />
            <Text
              style={[
                styles.tabText,
                { color: tab === "giftcards" ? colors.rose : colors.muted },
              ]}
            >
              Cartes cadeaux
            </Text>
          </Pressable>
        </View>

        {!games ? (
          <Loader label="Chargement du catalogue…" />
        ) : filteredGames.length === 0 ? (
          <Text
            style={[
              styles.empty,
              { color: colors.muted, borderColor: colors.border },
            ]}
          >
            Aucun résultat.
          </Text>
        ) : (
          <View style={styles.grid}>
            {filteredGames.slice(0, 8).map((game) => (
              <View key={game.id} style={styles.gridItem}>
                <GameCard game={game} products={products} />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* --- Comment ça marche --- */}
      <View style={[styles.band, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Comment ça marche
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
          Trois étapes, aucune inscription obligatoire.
        </Text>
        <View style={styles.steps}>
          {STEPS.map((step, index) => (
            <View
              key={step.title}
              style={[
                styles.stepCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.stepNumber, { color: colors.border }]}>
                {index + 1}
              </Text>
              <View style={[styles.stepIcon, { backgroundColor: colors.roseSoft }]}>
                <Ionicons
                  name={step.icon}
                  size={20}
                  color={colors.rose}
                />
              </View>
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {step.title}
              </Text>
              <Text style={[styles.stepText, { color: colors.muted }]}>
                {step.text}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* --- Paiement mobile money --- */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Paiement mobile money
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
              Payez avec l&apos;opérateur de votre choix, en toute sécurité.
            </Text>
          </View>
          <Badge label="Paiement sécurisé" tone="success" />
        </View>

        {getEnabledPaymentOperators(settings).map((operator) => {
          const logo = operatorImage(operator.id);
          return (
            <View
              key={operator.id}
              style={[
                styles.operator,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {logo ? (
                <Image source={logo} style={styles.operatorLogo} resizeMode="contain" />
              ) : (
                <View style={[styles.operatorLogo, { backgroundColor: operator.color }]} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.operatorName, { color: colors.text }]}>
                  {operator.name}
                </Text>
                <View style={styles.operatorPhoneRow}>
                  <Ionicons name="call-outline" size={12} color={colors.muted} />
                  <Text style={[styles.operatorNumber, { color: colors.muted }]}>
                    {operator.number}
                  </Text>
                </View>
                <Text style={[styles.operatorHolder, { color: colors.muted }]}>
                  {operator.holder}
                </Text>
              </View>
            </View>
          );
        })}

        <View style={[styles.warning, { backgroundColor: `${colors.red}14` }]}>
          <Ionicons name="warning" size={18} color={colors.red} />
          <Text style={[styles.warningText, { color: colors.red }]}>
            Envoyez le montant exact, puis indiquez la référence de la
            transaction lors de la validation de votre commande.
          </Text>
        </View>
      </View>

      {/* --- FAQ --- */}
      <View style={[styles.band, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Questions fréquentes
        </Text>
        <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
          Tout ce qu&apos;il faut savoir avant de commander.
        </Text>
        {FAQ.map((item, index) => {
          const open = openFaq === index;
          return (
            <View
              key={item.question}
              style={[
                styles.faq,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => setOpenFaq(open ? null : index)}
                style={styles.faqHead}
              >
                <Text style={[styles.faqQuestion, { color: colors.text }]}>
                  {item.question}
                </Text>
                <Ionicons
                  name={open ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={colors.muted}
                />
              </Pressable>
              {open ? (
                <Text style={[styles.faqAnswer, { color: colors.muted }]}>
                  {item.answer}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* --- CTA final --- */}
      <LinearGradient
        colors={[...gradients.brand]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.finalCta}
      >
        <Text style={styles.finalTitle}>Prêt à jouer ?</Text>
        <Text style={styles.finalSubtitle}>
          Rechargez votre compte en moins de deux minutes.
        </Text>
        <Pressable
          onPress={() => goCatalogue("topup")}
          style={({ pressed }) => [
            styles.finalButton,
            { opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <Text style={[styles.finalButtonText, { color: colors.rose }]}>
            Commencer une recharge
          </Text>
          <Ionicons name="arrow-forward" size={15} color={colors.rose} />
        </Pressable>
      </LinearGradient>

    </ScrollView>
  );
}

function TrustItem({
  icon,
  label,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.trustItem}>
      <Ionicons name={icon} size={14} color={color} />
      <Text style={[styles.trustText, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 112,
  },
  hero: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.overlay.soft,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  heroTitle: {
    marginTop: 14,
    fontSize: 30,
    lineHeight: 33,
    fontWeight: "900",
    letterSpacing: -0.8,
  },
  heroSubtitle: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 20,
  },
  ctaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 18,
  },
  ctaPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  ctaPrimaryText: {
    fontSize: 14,
    fontWeight: "800",
  },
  ctaSecondary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  ctaSecondaryText: {
    fontSize: 14,
    fontWeight: "700",
  },
  trustRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 16,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trustText: {
    fontSize: 11,
    fontWeight: "600",
  },
  stats: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 20,
    paddingTop: 16,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
  },
  statValue: {
    fontSize: 17,
    fontWeight: "900",
  },
  preview: {
    marginTop: 22,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  previewMedia: {
    height: 128,
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  previewCaption: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 10,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  previewGame: {
    color: palette.brand.onSolid,
    fontSize: 11,
    fontWeight: "600",
  },
  previewProduct: {
    color: palette.brand.onSolid,
    fontSize: 17,
    fontWeight: "900",
  },
  reduction: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reductionText: {
    color: palette.brand.onSolid,
    fontSize: 10,
    fontWeight: "800",
  },
  previewBody: {
    padding: 12,
    gap: 10,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewRowLabel: {
    fontSize: 12,
  },
  previewRowValue: {
    fontFamily: "monospace",
    fontSize: 13,
    fontWeight: "700",
  },
  previewTotalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  previewTotal: {
    fontSize: 18,
    fontWeight: "900",
  },
  previewSecure: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewSecureText: {
    flex: 1,
    fontSize: 11,
    fontWeight: "700",
  },
  heroDots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catalogue: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  band: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginTop: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -6,
  },
  gridItem: {
    width: "50%",
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  empty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 24,
    textAlign: "center",
    fontSize: 13,
    marginTop: 4,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 14,
  },
  steps: {
    gap: 10,
    marginTop: 18,
  },
  stepCard: {
    position: "relative",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  stepNumber: {
    position: "absolute",
    right: 14,
    top: 8,
    fontSize: 48,
    fontWeight: "900",
    opacity: 0.35,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: "800",
  },
  stepText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
  },
  operator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  operatorLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  operatorName: {
    fontSize: 14,
    fontWeight: "800",
  },
  operatorPhoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  operatorNumber: {
    fontSize: 12,
  },
  operatorHolder: {
    fontSize: 11,
    marginTop: 1,
  },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 12,
    marginTop: 2,
  },
  warningText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  faq: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
  },
  faqHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  faqAnswer: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 18,
  },
  finalCta: {
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 18,
    padding: 22,
    gap: 6,
  },
  finalTitle: {
    color: palette.brand.onSolid,
    fontSize: 22,
    fontWeight: "900",
  },
  finalSubtitle: {
    color: palette.brand.onSolid,
    fontSize: 12,
  },
  finalButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: palette.brand.onSolid,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 10,
  },
  finalButtonText: {
    fontSize: 14,
    fontWeight: "800",
  },
});
