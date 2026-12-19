import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { isGameUnavailable } from "@/lib/unavailable-games";
import type { Game, Product } from "@/types/catalog";

interface GameCardProps {
  game: Game;
  products?: Product[];
  className?: string;
}

export function GameCard({ game, products = [], className }: GameCardProps) {
  const { t } = useTranslation();
  const unavailable = isGameUnavailable(game, products);

  const cardInner = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden">
        {game.image ? (
          <img
            src={game.image}
            alt={game.name}
            loading="lazy"
            className={cn(
              "size-full object-cover transition-transform duration-300",
              unavailable ? "grayscale" : "group-hover:scale-105",
            )}
          />
        ) : (
          <div
            className={cn(
              "grid size-full place-items-center bg-gradient-to-br text-white",
              game.accent,
              unavailable && "grayscale",
            )}
          >
            <span className="text-3xl font-black tracking-tight drop-shadow">
              {game.initials}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
        {unavailable ? (
          <Badge className="absolute left-2 top-2 border-transparent bg-zinc-900/90 text-white shadow-sm">
            Indisponible
          </Badge>
        ) : game.popular ? (
          <Badge className="absolute left-2 top-2 border-transparent bg-white/95 text-instagram-rose shadow-sm">
            {t("common.popular")}
          </Badge>
        ) : null}
        {!unavailable ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
            <Clock className="size-3" /> {game.deliveryMinutes} min
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold">{game.name}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {game.publisher}
            </p>
          </div>
          {!unavailable ? (
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-instagram-rose" />
          ) : null}
        </div>
      </div>
    </>
  );

  if (unavailable) {
    return (
      <div
        className={cn(
          "group relative flex cursor-not-allowed flex-col overflow-hidden rounded-lg border border-border bg-card opacity-60 shadow-card",
          className,
        )}
        aria-disabled="true"
      >
        {cardInner}
      </div>
    );
  }

  return (
    <Link
      to={`/jeu/${game.slug}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-instagram-rose/40 hover:shadow-card-hover focus-ring",
        className,
      )}
    >
      {cardInner}
    </Link>
  );
}
