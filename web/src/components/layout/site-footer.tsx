import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Clock, Lock, Mail, MessageCircle, Zap } from "lucide-react";
import { ADMIN_SMS_PHONE } from "@/lib/constants";

const WHATSAPP_NUMBER = ADMIN_SMS_PHONE.replace(/\D/g, "").replace(/^0/, "261");

export function SiteFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-border bg-instagram-bgSecondary pt-20 pb-24 dark:bg-neutral-950 md:pb-24">
      <div className="container-page grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-gradient text-white">
              <Zap className="size-4" fill="currentColor" />
            </span>
            <span className="text-base font-extrabold">
              Micka<span className="text-gradient">Store</span>
            </span>
          </Link>
          <p className="max-w-xs text-sm text-muted-foreground">
            {t("footer.tagline")}
          </p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4" />
            {t("footer.hours")}
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            {t("footer.shop")}
          </h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-instagram-rose">
                {t("home.topupTab")}
              </Link>
            </li>
            <li>
              <Link to="/cartes-cadeaux" className="hover:text-instagram-rose">
                {t("nav.giftCards")}
              </Link>
            </li>
            <li>
              <Link to="/commandes" className="hover:text-instagram-rose">
                {t("nav.orders")}
              </Link>
            </li>
            <li>
              <Link to="/suivi" className="hover:text-instagram-rose">
                {t("nav.track")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            {t("footer.company")}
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
              <a href="#faq" className="hover:text-instagram-rose">
                {t("home.faqTitle")}
              </a>
            </li>
            <li>
              <Link to="/mentions-legales" className="hover:text-instagram-rose">
                {t("footer.terms")}
              </Link>
            </li>
            <li>
              <Link to="/confidentialite" className="hover:text-instagram-rose">
                {t("footer.privacy")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            {t("footer.help")}
          </h2>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-instagram-rose"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            </li>
            <li className="flex items-center gap-2 text-muted-foreground">
              <Mail className="size-4" /> support@mickastore.mg
            </li>
          </ul>
        </div>
      </div>

      <div className="container-page mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} MickaStore. {t("footer.rights")}
        </p>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1 hover:text-instagram-rose"
        >
          <Lock className="size-3" /> Administration
        </Link>
      </div>
    </footer>
  );
}
