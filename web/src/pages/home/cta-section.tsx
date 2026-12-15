import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CtaSection() {
  const { t } = useTranslation();

  return (
    <section className="container-page py-12">
      <div className="relative overflow-hidden rounded-2xl bg-brand-gradient px-6 py-10 text-white sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-white/15 blur-2xl"
        />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t("home.ctaTitle")}
            </h2>
            <p className="mt-1 text-sm text-white/85">{t("home.ctaSubtitle")}</p>
          </div>
          <Button
            asChild
            size="lg"
            className="bg-white text-instagram-rose hover:bg-white/90"
          >
            <Link to="/cartes-cadeaux">
              {t("home.ctaButton")}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
