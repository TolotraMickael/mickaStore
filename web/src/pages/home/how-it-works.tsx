import { useTranslation } from "react-i18next";
import { CreditCard, Gamepad2, PackageCheck } from "lucide-react";

const STEPS = [
  { icon: Gamepad2, titleKey: "home.step1Title", textKey: "home.step1Text" },
  { icon: CreditCard, titleKey: "home.step2Title", textKey: "home.step2Text" },
  { icon: PackageCheck, titleKey: "home.step3Title", textKey: "home.step3Text" },
] as const;

export function HowItWorks() {
  const { t } = useTranslation();

  return (
    <section className="border-y border-border bg-instagram-bgSecondary py-12 dark:bg-neutral-950">
      <div className="container-page">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("home.howTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("home.howSubtitle")}
          </p>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.titleKey}
                className="relative rounded-lg border border-border bg-card p-5 shadow-card"
              >
                <span className="absolute right-4 top-4 text-4xl font-black text-muted-foreground/15">
                  {index + 1}
                </span>
                <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-instagram-rose">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold">{t(step.titleKey)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {t(step.textKey)}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
