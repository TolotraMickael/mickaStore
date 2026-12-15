import { usePageMeta } from "@/hooks/use-page-meta";
import { CatalogSection } from "@/pages/home/catalog-section";
import { CtaSection } from "@/pages/home/cta-section";
import { FaqSection } from "@/pages/home/faq-section";
import { HomeHero } from "@/pages/home/home-hero";
import { HowItWorks } from "@/pages/home/how-it-works";
import { PaymentsSection } from "@/pages/home/payments-section";

export default function HomePage() {
  usePageMeta({
    title: "MickaStore - Recharge de jeux, UC et cartes cadeaux à Madagascar",
    description:
      "Rechargez vos diamants Free Fire, Mobile Legends, PUBG et plus de 12 jeux. Cartes cadeaux Google Play, Steam, PlayStation. Paiement Mvola, Airtel Money, Orange Money.",
    canonicalPath: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Store",
      name: "MickaStore",
      description:
        "Boutique malgache de recharges de jeux et cartes cadeaux.",
      areaServed: "MG",
      paymentAccepted: "Mobile Money",
      openingHours: "Mo-Su 08:00-22:00",
    },
  });

  return (
    <>
      <HomeHero />
      <CatalogSection />
      <HowItWorks />
      <PaymentsSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}
