import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/use-page-meta";

export default function NotFoundPage() {
  const { t } = useTranslation();
  usePageMeta({ title: "Page introuvable" });

  return (
    <div className="container-page py-24 text-center">
      <p className="text-6xl font-black text-gradient">404</p>
      <h1 className="mt-3 text-2xl font-extrabold">Page introuvable</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <Button className="mt-6" asChild>
        <Link to="/">
          <ArrowLeft className="size-4" /> {t("nav.home")}
        </Link>
      </Button>
    </div>
  );
}
