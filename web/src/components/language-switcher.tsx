import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();

  return (
    <label
      className={cn(
        "relative inline-flex items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
      title={t("lang.label")}
    >
      <Globe className="size-4" aria-hidden="true" />
      <select
        value={i18n.language}
        onChange={(event) =>
          void i18n.changeLanguage(event.target.value as LanguageCode)
        }
        className="cursor-pointer appearance-none bg-transparent py-2 pr-1 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        aria-label={t("lang.label")}
      >
        {SUPPORTED_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.code.toUpperCase()}
          </option>
        ))}
      </select>
    </label>
  );
}
