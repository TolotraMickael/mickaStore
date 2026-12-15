import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  { questionKey: "home.faq1Q", answerKey: "home.faq1A" },
  { questionKey: "home.faq2Q", answerKey: "home.faq2A" },
  { questionKey: "home.faq3Q", answerKey: "home.faq3A" },
  { questionKey: "home.faq4Q", answerKey: "home.faq4A" },
] as const;

export function FaqSection() {
  const { t } = useTranslation();

  return (
    <section
      id="faq"
      className="border-y border-border bg-instagram-bgSecondary py-12 dark:bg-neutral-950"
    >
      <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("home.faqTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("home.faqSubtitle")}
          </p>
        </div>

        <div className="space-y-2">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.questionKey}
              className="group rounded-lg border border-border bg-card px-4 py-3 shadow-card [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold focus-ring">
                {t(item.questionKey)}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t(item.answerKey)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
