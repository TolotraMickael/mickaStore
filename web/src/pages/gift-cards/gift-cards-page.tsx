import { useTranslation } from "react-i18next";
import { Gift } from "lucide-react";
import { GameCard } from "@/components/catalog/game-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGiftCards, useProducts } from "@/hooks/use-catalog";
import { usePageMeta } from "@/hooks/use-page-meta";

export default function GiftCardsPage() {
  const { t } = useTranslation();
  const giftCards = useGiftCards();
  const products = useProducts();

  usePageMeta({
    title: "Cartes cadeaux - Google Play, Steam, PlayStation",
    description:
      "Achetez vos cartes cadeaux Google Play, App Store, Steam, PlayStation, Xbox et Razer Gold à Madagascar. Livraison par e-mail.",
    canonicalPath: "/cartes-cadeaux",
  });

  return (
    <div className="container-page py-8">
      <header className="max-w-2xl">
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span className="mr-4 inline-flex size-11 items-center justify-center rounded-xl bg-brand-soft text-instagram-rose">
            <Gift className="size-5" />
          </span>
          {t("giftCards.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("giftCards.subtitle")}
        </p>
      </header>

      {giftCards.isLoading ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-56" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {(giftCards.data ?? []).map((card) => (
            <GameCard key={card.id} game={card} products={products.data ?? []} />
          ))}
        </div>
      )}
    </div>
  );
}
