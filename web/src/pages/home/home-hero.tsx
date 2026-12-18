import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Gift,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HeroOffer = {
  id: string;
  slug: string;
  name: string;
  pack: string;
  discount?: string;
  playerLabel: string;
  playerValue: string;
  price: string;
  image?: string;
  accent: string;
  initials: string;
  headline: string;
  subtitle: string;
};

const HERO_OFFERS: HeroOffer[] = [
  {
    id: "freefire",
    slug: "free-fire",
    name: "Free Fire",
    pack: "110 diamants",
    discount: "-12%",
    playerLabel: "ID joueur",
    playerValue: "284 917 553",
    price: "11 000 Ar",
    image: "/images/games/freefire-bg.webp",
    accent: "from-orange-500 to-red-600",
    initials: "FF",
    headline: "Vos diamants Free Fire, livrés en quelques minutes.",
    subtitle: "Recharge rapide et sécurisée pour Free Fire. Paiement Mvola, Airtel Money ou Orange Money.",
  },
  {
    id: "mlbb",
    slug: "mobile-legends",
    name: "Mobile Legends",
    pack: "86 diamants",
    discount: "-10%",
    playerLabel: "User ID (Zone)",
    playerValue: "49102841 (2015)",
    price: "8 500 Ar",
    image: "/images/games/mlbb-bg.webp",
    accent: "from-blue-500 to-indigo-700",
    initials: "ML",
    headline: "Vos diamants Mobile Legends, livrés en quelques minutes.",
    subtitle: "Rechargez vos diamants Mobile Legends en toute simplicité, avec paiement mobile money.",
  },
  {
    id: "pubg",
    slug: "pubg-mobile",
    name: "PUBG Mobile",
    pack: "60 UC",
    discount: "-8%",
    playerLabel: "Player ID",
    playerValue: "5192048371",
    price: "4 900 Ar",
    image: "/images/games/pubg-bg.webp",
    accent: "from-yellow-500 to-amber-700",
    initials: "PUBG",
    headline: "Vos UC PUBG Mobile, livrés en quelques minutes.",
    subtitle: "Préparez votre prochaine partie avec une recharge PUBG Mobile rapide et sécurisée.",
  },
  {
    id: "bloodstrike",
    slug: "blood-strike",
    name: "Blood Strike",
    pack: "100 Gold",
    playerLabel: "ID joueur",
    playerValue: "739104829",
    price: "5 500 Ar",
    image: "/images/games/bloodstrike-bg.webp",
    accent: "from-red-600 to-rose-900",
    initials: "BS",
    headline: "Vos Golds Blood Strike, livrés en quelques minutes.",
    subtitle: "Recharge Blood Strike rapide, avec paiement sécurisé et livraison en quelques minutes.",
  },
];

const HERO_ROTATION_MS = 8000;

export function HomeHero() {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % HERO_OFFERS.length);
    }, HERO_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const offer = HERO_OFFERS[activeIndex];

  return (
    <section className="relative overflow-hidden border-b border-border bg-brand-soft">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-instagram-rose/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/4 size-80 rounded-full bg-instagram-purple/15 blur-3xl"
      />

      <div className="container-page relative grid items-center gap-10 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
        <div className="animate-slide-up">
          <Badge className="gap-1.5">
            <Sparkles className="size-3.5" />
            {t("home.badge")}
          </Badge>

          <h1 key={`hero-title-${offer.id}`} className="mt-4 text-3xl font-black leading-[1.08] tracking-tight animate-fade-scale sm:text-4xl lg:text-5xl">
            {offer.headline}
          </h1>
          <p key={`hero-sub-${offer.id}`} className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground animate-fade-scale sm:text-base">
            {offer.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <a href="#catalogue">
                <Zap className="size-4" fill="currentColor" />
                {t("home.heroCta")}
              </a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/cartes-cadeaux">
                <Gift className="size-4" />
                {t("home.heroSecondary")}
              </Link>
            </Button>
          </div>

          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-instagram-green" />
              {t("game.securePayment")}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Clock className="size-4 text-instagram-blue" />
              {t("game.instantDelivery")}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <BadgeCheck className="size-4 text-instagram-rose" />
              {t("game.support247")}
            </li>
          </ul>

          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <dt className="text-xs text-muted-foreground">
                {t("home.statGames")}
              </dt>
              <dd className="text-xl font-extrabold">12+</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t("home.statDelivery")}
              </dt>
              <dd className="text-xl font-extrabold">5 - 15 min</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t("home.statOperators")}
              </dt>
              <dd className="text-xl font-extrabold">3</dd>
            </div>
          </dl>
        </div>

        <div
          className="relative mx-auto w-full max-w-sm animate-scale-in lg:max-w-none"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="absolute -inset-3 rounded-[2rem] bg-brand-gradient opacity-20 blur-2xl" />
          <div
            key={offer.id}
            className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-card-hover animate-slide-in-right"
          >
            <div className="relative h-36 overflow-hidden">
              {offer.image ? (
                <img
                  src={offer.image}
                  alt=""
                  className="size-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div
                  className={cn(
                    "flex size-full items-center justify-center bg-gradient-to-br text-white",
                    offer.accent,
                  )}
                >
                  <span className="text-4xl font-black tracking-tight drop-shadow-md">
                    {offer.initials}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                <div>
                  <p className="text-xs font-medium opacity-80">{offer.name}</p>
                  <p className="text-lg font-extrabold">{offer.pack}</p>
                </div>
                {offer.discount ? (
                  <span className="rounded-full bg-instagram-green px-2.5 py-1 text-xs font-bold">
                    {offer.discount}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
                <span className="text-muted-foreground">{offer.playerLabel}</span>
                <span className="font-mono font-semibold">{offer.playerValue}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="text-lg font-extrabold text-instagram-rose">
                  {offer.price}
                </span>
              </div>
              <Link
                to={`/jeu/${offer.slug}`}
                className="flex items-center justify-between rounded-lg border border-instagram-green/30 bg-instagram-green/10 px-3 py-2 text-xs font-semibold text-instagram-green transition-colors hover:bg-instagram-green/15 focus-ring"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="size-4" /> Paiement sécurisé
                </span>
                <ArrowRight className="size-4" />
              </Link>

              <div className="flex items-center justify-center gap-2 pt-1">
                {HERO_OFFERS.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Afficher ${item.name}`}
                    aria-current={index === activeIndex}
                    onClick={() => setActiveIndex(index)}
                    className={cn(
                      "h-2 rounded-full transition-all focus-ring",
                      index === activeIndex
                        ? "w-6 bg-instagram-rose"
                        : "w-2 bg-border hover:bg-muted-foreground/40",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
