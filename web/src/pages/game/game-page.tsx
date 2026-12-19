import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  LoaderCircle,
  MessageCircle,
  ShieldCheck,
  ShoppingCart,
  XCircle,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGame, useProducts } from "@/hooks/use-catalog";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr } from "@/lib/format";
import { isGameUnavailable } from "@/lib/unavailable-games";
import { playerVerifyConfigured, verifyPlayerAccount } from "@/lib/player-verify";
import { useVerifyFF } from "@/lib/use-verify-ff";
import { useVerifyPubg } from "@/lib/use-verify-pubg";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { useCartStore } from "@/store/cart-store";
import type { GameField } from "@/types/catalog";

function FieldInputs({
  fields,
  values,
  onChange,
}: {
  fields: GameField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const { t } = useTranslation();
  if (!fields.length) return null;

  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <label key={field.key} className="block text-sm font-medium">
          {t(field.labelKey)}
          <Input
            value={values[field.key] ?? ""}
            onChange={(event) => onChange(field.key, event.target.value)}
            placeholder={t(field.placeholderKey)}
            required={field.required}
            inputMode={field.key === "playerId" ? "numeric" : "text"}
            className="mt-1"
          />
        </label>
      ))}
    </div>
  );
}

export default function GamePage() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const game = useGame(slug);
  const products = useProducts(game.data?.id);
  const addToCart = useCartStore((state) => state.add);
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [dialogAction, setDialogAction] = useState<"buy" | "cart" | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [verifyMessage, setVerifyMessage] = useState("");
  const ffVerify = useVerifyFF();
  const pubgVerify = useVerifyPubg();

  const selected = useMemo(
    () => products.data?.find((product) => product.id === selectedId) ?? null,
    [products.data, selectedId],
  );

  usePageMeta({
    title: game.data
      ? `${game.data.name} - Recharge instantanée`
      : "Jeu introuvable",
    description: game.data
      ? `Rechargez ${game.data.name} (${game.data.publisher}) avec MickaStore. Livraison en ${game.data.deliveryMinutes} minutes, paiement mobile money.`
      : "Ce jeu n'est pas disponible sur MickaStore.",
    canonicalPath: `/jeu/${slug}`,
  });

  if (game.isLoading) {
    return (
      <div className="container-page space-y-4 py-8">
        <Skeleton className="h-40 w-full" />
        <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!game.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold">{t("game.notFound")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("game.notFoundText")}
        </p>
        <Button className="mt-6" asChild>
          <Link to="/">
            <ArrowLeft className="size-4" /> {t("nav.home")}
          </Link>
        </Button>
      </div>
    );
  }

  const currentGame = game.data;
  if (isGameUnavailable(currentGame, products.data ?? [])) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold">{currentGame.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette offre est indisponible à l'achat pour le moment.
        </p>
        <Button className="mt-6" asChild>
          <Link to="/">
            <ArrowLeft className="size-4" /> {t("nav.home")}
          </Link>
        </Button>
      </div>
    );
  }
  const isFreeFire = currentGame?.id === "freefire";
  const isPubg = currentGame?.id === "pubg";
  const missingField = currentGame.fields.some(
    (field) => field.required && !fields[field.key]?.trim(),
  );
  const ready = Boolean(selected) && !missingField;
  const playerIdValue = (fields.playerId ?? "").trim();
  const canVerify = playerIdValue.length >= 4 && !missingField;
  const ffBlocked = isFreeFire && ffVerify.state.status === "not_found";
  const pubgBlocked = isPubg && pubgVerify.state.status === "not_found";

  const handleVerify = async () => {
    if (!canVerify) {
      if (isFreeFire) {
        await ffVerify.verify(playerIdValue);
      } else if (isPubg) {
        await pubgVerify.verify(playerIdValue);
      } else {
        setVerifyStatus("error");
        setVerifyMessage("Renseignez d'abord l'ID joueur (et la zone/serveur si demandé).");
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
      gameId: currentGame.id,
      playerId: playerIdValue,
      zoneId: fields.zoneId,
      serverId: fields.serverId,
    });
    if (result.ok) {
      setVerifyStatus("ok");
      setVerifyMessage(result.nickname ? `Compte trouvé : ${result.nickname}` : (result.message || "Compte joueur vérifié."));
      if (result.nickname) {
        setFields((current) => ({ ...current, playerName: result.nickname || "" }));
      }
    } else {
      setVerifyStatus("error");
      setVerifyMessage(result.message || "Impossible de vérifier cet ID.");
    }
  };

  const orderMessage = selected
    ? [
        `Bonjour MickaStore, je souhaite commander :`,
        `• ${currentGame.name} - ${selected.name}`,
        ...currentGame.fields.map(
          (field) =>
            `• ${t(field.labelKey)} : ${fields[field.key] || "(à préciser)"}`,
        ),
        `Total : ${formatAr(selected.priceAr)}`,
      ].join("\n")
    : "";

  return (
    <div className="container-page py-6 sm:py-8">
      <nav className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          {t("nav.home")}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate font-medium text-foreground">
          {currentGame.name}
        </span>
      </nav>

      <section className="relative overflow-hidden rounded-xl border border-border shadow-card">
        <div className="absolute inset-0">
          <div
            className={cn(
              "absolute inset-0 bg-gradient-to-br",
              currentGame.accent,
            )}
          />
          {currentGame.image ? (
            <img
              src={currentGame.image.replace(/\.(png|webp|jpe?g|avif)$/i, "-bg.webp")}
              alt=""
              className="absolute inset-0 size-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/20" />
        </div>
        <div className="relative flex flex-col gap-4 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/15 text-xl font-black backdrop-blur">
              {currentGame.image ? (
                <img
                  src={currentGame.image}
                  alt={currentGame.name}
                  className="size-full object-cover"
                />
              ) : (
                currentGame.initials
              )}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {currentGame.name}
              </h1>
              <p className="text-sm text-white/75">{currentGame.publisher}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 backdrop-blur">
                  <Clock className="size-3.5" /> {currentGame.deliveryMinutes}{" "}
                  {t("common.minutes")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 backdrop-blur">
                  <ShieldCheck className="size-3.5" />{" "}
                  {t("game.securePayment")}
                </span>
              </div>
            </div>
          </div>
          <Badge className="w-fit border-transparent bg-white/90 text-instagram-rose">
            <Zap className="size-3" fill="currentColor" /> Instantané
          </Badge>
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <section>
          <h2 className="text-lg font-bold">{t("game.chooseAmount")}</h2>
          {products.isLoading ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(products.data ?? []).map((product) => {
                const active = product.id === selectedId;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setSelectedId(product.id)}
                    className={cn(
                      "relative flex items-center justify-between gap-3 rounded-lg border bg-card p-4 text-left shadow-card transition-all hover:border-instagram-rose/40 focus-ring",
                      active
                        ? "border-instagram-rose ring-2 ring-instagram-rose/20"
                        : "border-border",
                    )}
                    aria-pressed={active}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {product.name}
                      </p>
                      <p className="mt-1 text-sm">
                        <span className="font-extrabold">
                          {formatAr(product.priceAr)}
                        </span>
                        {product.oldPriceAr ? (
                          <span className="ml-2 text-xs text-muted-foreground line-through">
                            {formatAr(product.oldPriceAr)}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    {product.badge ? (
                      <Badge className="shrink-0">{product.badge}</Badge>
                    ) : active ? (
                      <BadgeCheck className="size-5 shrink-0 text-instagram-rose" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">{t("game.playerInfo")}</h2>
            <div className="mt-3">
              <FieldInputs
                fields={currentGame.fields}
                values={fields}
                onChange={(key, value) => {
                  setFields((current) => ({ ...current, [key]: value }));
                  if (key === "playerId" || key === "zoneId" || key === "serverId") {
                    setVerifyStatus("idle");
                    setVerifyMessage("");
                  }
                }}
              />
              {currentGame.fields.some((field) => field.key === "playerId") ? (
                <div className="mt-3 space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => void handleVerify()}
                    disabled={
                      isFreeFire
                        ? ffVerify.state.status === "loading"
                        : isPubg
                          ? pubgVerify.state.status === "loading"
                          : verifyStatus === "loading"
                    }
                  >
                    {isFreeFire ? (
                      ffVerify.state.status === "loading" ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : ffVerify.state.status === "success" ? (
                        <CheckCircle2 className="size-4 text-instagram-green" />
                      ) : ffVerify.state.status === "not_found" ? (
                        <XCircle className="size-4 text-destructive" />
                      ) : ffVerify.state.status === "fallback" ? (
                        <ShieldCheck className="size-4 text-amber-600" />
                      ) : (
                        <ShieldCheck className="size-4" />
                      )
                    ) : isPubg ? (
                      pubgVerify.state.status === "loading" ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : pubgVerify.state.status === "success" ? (
                        <CheckCircle2 className="size-4 text-instagram-green" />
                      ) : pubgVerify.state.status === "not_found" ? (
                        <XCircle className="size-4 text-destructive" />
                      ) : pubgVerify.state.status === "fallback" ? (
                        <ShieldCheck className="size-4 text-amber-600" />
                      ) : (
                        <ShieldCheck className="size-4" />
                      )
                    ) : verifyStatus === "loading" ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : verifyStatus === "ok" ? (
                      <CheckCircle2 className="size-4 text-instagram-green" />
                    ) : verifyStatus === "error" ? (
                      <XCircle className="size-4 text-destructive" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}
                    Vérifier l'ID joueur
                  </Button>
                  {isFreeFire ? (
                    <>
                      {ffVerify.state.status === "success" ? (
                        <p className="rounded-md bg-instagram-green/10 px-3 py-2 text-xs text-instagram-green">
                          Pseudo : {ffVerify.state.nickname}
                        </p>
                      ) : null}
                      {ffVerify.state.status === "not_found" ? (
                        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {ffVerify.state.error}
                        </p>
                      ) : null}
                      {ffVerify.state.status === "fallback" ? (
                        <p className="rounded-md bg-amber-500/15 px-3 py-2 text-xs text-amber-800">
                          {ffVerify.state.error}
                        </p>
                      ) : null}
                    </>
                  ) : isPubg ? (
                    <>
                      {pubgVerify.state.status === "success" ? (
                        <p className="rounded-md bg-instagram-green/10 px-3 py-2 text-xs text-instagram-green">
                          Pseudo : {pubgVerify.state.nickname}
                        </p>
                      ) : null}
                      {pubgVerify.state.status === "not_found" ? (
                        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {pubgVerify.state.error}
                        </p>
                      ) : null}
                      {pubgVerify.state.status === "fallback" ? (
                        <p className="rounded-md bg-amber-500/15 px-3 py-2 text-xs text-amber-800">
                          {pubgVerify.state.error}
                        </p>
                      ) : null}
                    </>
                  ) : verifyMessage ? (
                    <p
                      className={cn(
                        "rounded-md px-3 py-2 text-xs",
                        verifyStatus === "ok"
                          ? "bg-instagram-green/10 text-instagram-green"
                          : verifyStatus === "error"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {verifyMessage}
                    </p>
                  ) : null}
                  {!isFreeFire && !isPubg && !playerVerifyConfigured() ? (
                    <p className="text-[11px] text-muted-foreground">
                      Vérification automatique en attente de configuration serveur. L'ID saisi sera utilisé pour la commande.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">
                  {t("game.chooseAmount")}
                </dt>
                <dd className="font-medium">
                  {selected ? selected.name : "-"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{t("game.deliveryTime")}</dt>
                <dd className="font-medium">
                  ~{currentGame.deliveryMinutes} {t("common.minutes")}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 text-base">
                <dt className="font-semibold">Total</dt>
                <dd className="font-extrabold text-instagram-rose">
                  {selected ? formatAr(selected.priceAr) : "-"}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-2 flex flex-col gap-2">
              <Button
                className="w-full flex gap-2 items-center"
                disabled={!selected}
                onClick={() => {
                  if (!game.data) return;
                  if (!ready) {
                    setDialogAction("buy");
                    return;
                  }
                  addToCart({
                    gameId: currentGame.id,
                    productId: selected!.id,
                    fields: { ...fields },
                  });
                  navigate("/panier");
                }}
              >
                <ShoppingCart className="size-4" />
                {t("game.buyNow")}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={!ready}
                asChild={ready}
              >
                {ready ? (
                  <a
                    href={whatsappLink(orderMessage)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex gap-2 items-center"
                  >
                    <MessageCircle className="size-4" /> Commander via WhatsApp
                  </a>
                ) : (
                  <span className="flex gap-2 items-center">
                    <MessageCircle className="size-4" /> Commander via WhatsApp
                  </span>
                )}
              </Button>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-instagram-green" />
              {t("game.checkoutSoon")}
            </p>
          </div>
        </aside>
      </div>

      <Dialog
        open={dialogAction !== null}
        onOpenChange={(open) => (open ? null : setDialogAction(null))}
      >
        <DialogContent>
          <DialogTitle>{t("game.playerInfo")}</DialogTitle>
          <DialogDescription className="mt-2">
            {!selected
              ? t("game.chooseAmount")
              : "Renseignez les informations du joueur pour continuer."}
          </DialogDescription>
          <div className="mt-4">
            <FieldInputs
              fields={currentGame.fields}
              values={fields}
              onChange={(key, value) => {
                setFields((current) => ({ ...current, [key]: value }));
                if (key === "playerId" || key === "zoneId" || key === "serverId") {
                  setVerifyStatus("idle");
                  setVerifyMessage("");
                  ffVerify.reset();
                  pubgVerify.reset();
                }
              }}
            />
            {isFreeFire ? (
              <>
                {ffVerify.state.status === "success" ? (
                  <p className="mt-3 rounded-md bg-instagram-green/10 px-3 py-2 text-xs text-instagram-green">
                    Pseudo : {ffVerify.state.nickname}
                  </p>
                ) : null}
                {ffVerify.state.status === "not_found" ? (
                  <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {ffVerify.state.error}
                  </p>
                ) : null}
                {ffVerify.state.status === "fallback" ? (
                  <p className="mt-3 rounded-md bg-amber-500/15 px-3 py-2 text-xs text-amber-800">
                    {ffVerify.state.error}
                  </p>
                ) : null}
              </>
            ) : isPubg ? (
              <>
                {pubgVerify.state.status === "success" ? (
                  <p className="mt-3 rounded-md bg-instagram-green/10 px-3 py-2 text-xs text-instagram-green">
                    Pseudo : {pubgVerify.state.nickname}
                  </p>
                ) : null}
                {pubgVerify.state.status === "not_found" ? (
                  <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {pubgVerify.state.error}
                  </p>
                ) : null}
                {pubgVerify.state.status === "fallback" ? (
                  <p className="mt-3 rounded-md bg-amber-500/15 px-3 py-2 text-xs text-amber-800">
                    {pubgVerify.state.error}
                  </p>
                ) : null}
              </>
            ) : verifyMessage ? (
              <p
                className={cn(
                  "mt-3 rounded-md px-3 py-2 text-xs",
                  verifyStatus === "ok"
                    ? "bg-instagram-green/10 text-instagram-green"
                    : verifyStatus === "error"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {verifyMessage}
              </p>
            ) : null}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleVerify()}
              disabled={
                isFreeFire
                  ? ffVerify.state.status === "loading"
                  : isPubg
                    ? pubgVerify.state.status === "loading"
                    : verifyStatus === "loading"
              }
            >
              {(isFreeFire && ffVerify.state.status === "loading") || (isPubg && pubgVerify.state.status === "loading") ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              Vérifier
            </Button>
            <Button
              disabled={missingField || ffBlocked || pubgBlocked}
              onClick={() => {
                if (selected) {
                  addToCart({
                    gameId: currentGame.id,
                    productId: selected.id,
                    fields: { ...fields },
                  });
                }
                setDialogAction(null);
                navigate("/panier");
              }}
            >
              {t("common.continue")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
