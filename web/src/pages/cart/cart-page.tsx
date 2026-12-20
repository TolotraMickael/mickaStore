import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CreditCard, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/use-catalog";
import { usePageMeta } from "@/hooks/use-page-meta";
import { ALL_GAMES, findGame } from "@/data/catalog";
import { formatAr } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { useCartStore } from "@/store/cart-store";

export default function CartPage() {
  const { t } = useTranslation();
  const lines = useCartStore((state) => state.lines);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const products = useProducts();

  usePageMeta({
    title: "Mon panier",
    description: "Vérifiez votre commande MickaStore avant paiement.",
    canonicalPath: "/panier",
  });

  const detailed = lines
    .map((line) => {
      const product = (products.data ?? []).find(
        (item) => item.id === line.productId,
      );
      const game =
        findGame(line.gameId) ??
        ALL_GAMES.find((item) => item.id === line.gameId);
      return product && game ? { line, product, game } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const total = detailed.reduce(
    (sum, item) => sum + item.product.priceAr * item.line.quantity,
    0,
  );

  const message = [
    "Bonjour MickaStore, je souhaite commander :",
    ...detailed.map(
      (item) =>
        `• ${item.game.name} - ${item.product.name} × ${item.line.quantity} (${formatAr(
          item.product.priceAr * item.line.quantity,
        )})`,
    ),
    `Total : ${formatAr(total)}`,
  ].join("\n");

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        Mon panier
      </h1>

      {detailed.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-border p-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <ShoppingBag className="size-6" />
          </span>
          <h2 className="mt-4 text-base font-bold">{t("common.empty")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajoutez un jeu ou une carte cadeau pour commencer.
          </p>
          <Button className="mt-5" asChild>
            <Link to="/">{t("home.heroCta")}</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_0.5fr]">
          <ul className="space-y-3">
            {detailed.map(({ line, product, game }) => (
              <li
                key={line.productId}
                className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-card"
              >
                <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-sm font-black">
                  {game.image ? (
                    <img
                      src={game.image}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    game.initials
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{product.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {game.name}
                  </p>
                  {Object.entries(line.fields ?? {}).map(([key, value]) =>
                    value ? (
                      <p key={key} className="text-[11px] text-muted-foreground">
                        {key} : <span className="font-mono">{value}</span>
                      </p>
                    ) : null,
                  )}
                  <p className="mt-1 text-sm font-extrabold">
                    {formatAr(product.priceAr * line.quantity)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    onClick={() =>
                      setQuantity(line.productId, line.quantity - 1)
                    }
                    aria-label="Diminuer"
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <span className="w-6 text-center text-sm font-semibold">
                    {line.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    onClick={() =>
                      setQuantity(line.productId, line.quantity + 1)
                    }
                    aria-label="Augmenter"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                    onClick={() => remove(line.productId)}
                    aria-label="Supprimer"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-lg border border-border bg-card p-5 shadow-card lg:sticky lg:top-20">
            <h2 className="text-base font-bold">Récapitulatif</h2>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Sous-total</span>
              <span className="font-semibold">{formatAr(total)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-base">
              <span className="font-semibold">Total</span>
              <span className="font-extrabold text-instagram-rose">
                {formatAr(total)}
              </span>
            </div>
            <Button className="mt-4 w-full" size="lg" asChild>
              <Link to="/commander">
                <CreditCard className="size-4" /> Payer par mobile money
              </Link>
            </Button>
            <Button className="mt-2 w-full" variant="outline" asChild>
              <a href={whatsappLink(message)} target="_blank" rel="noreferrer">
                Commander via WhatsApp
              </a>
            </Button>
            <Button
              variant="ghost"
              className="mt-2 w-full text-xs text-muted-foreground"
              onClick={clear}
            >
              Vider le panier
            </Button>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Vérification manuelle entre 08h et 22h.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
