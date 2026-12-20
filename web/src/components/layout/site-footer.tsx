import { Link } from "react-router-dom";
import {
  Clock,
  Mail,
  MessageCircle,
  Phone,
  Zap,
} from "lucide-react";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { formatMgPhoneForWa, isStoreOpenNow, storeOpenLabel } from "@/lib/store-settings";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const settings = useStoreSettings();
  const whatsappNumber = formatMgPhoneForWa(settings.whatsapp);
  const open = isStoreOpenNow(settings);

  return (
    <footer className="mt-12 border-t border-border bg-instagram-bgSecondary pb-24 pt-20 dark:bg-neutral-950 md:pb-24">
      <div className="container-page">
        <div className="space-y-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-brand-gradient text-[var(--brand-on-solid)]">
              <Zap className="size-4" fill="currentColor" />
            </span>
            <span className="text-base font-extrabold">
              Micka<span className="text-gradient">Store</span>
            </span>
          </Link>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            La boutique malgache pour recharger vos jeux préférés, en toute
            simplicité.
          </p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4 shrink-0" />
            <span className={open ? undefined : "text-amber-600 dark:text-amber-400"}>
              {storeOpenLabel(settings)}
            </span>
          </p>
        </div>

        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
              Boutique
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-instagram-rose">
                  Recharges par ID
                </Link>
              </li>
              <li>
                <Link to="/cartes-cadeaux" className="hover:text-instagram-rose">
                  Cartes cadeaux
                </Link>
              </li>
              <li>
                <Link to="/commandes" className="hover:text-instagram-rose">
                  Commandes
                </Link>
              </li>
              <li>
                <Link to="/suivi" className="hover:text-instagram-rose">
                  Suivre ma commande
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
              MickaStore
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/a-propos" className="hover:text-instagram-rose">
                  À propos
                </Link>
              </li>
              <li>
                <Link to="/application" className="hover:text-instagram-rose">
                  Application Android
                </Link>
              </li>
              <li>
                <Link to="/mentions-legales" className="hover:text-instagram-rose">
                  Conditions d&apos;utilisation
                </Link>
              </li>
              <li>
                <Link to="/confidentialite" className="hover:text-instagram-rose">
                  Confidentialité
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
              Aide
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-instagram-rose"
                >
                  <MessageCircle className="size-4 shrink-0" /> WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={`https://${settings.messenger.replace(/^https?:\/\//, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 hover:text-instagram-rose"
                >
                  <MessageCircle className="size-4 shrink-0" /> Messenger
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-2 hover:text-instagram-rose"
                >
                  <Mail className="size-4 shrink-0" /> {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
              Support
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={`tel:${settings.whatsapp.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-2 hover:text-instagram-rose"
                >
                  <Phone className="size-4 shrink-0" /> {settings.whatsapp}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} MickaStore. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
}
