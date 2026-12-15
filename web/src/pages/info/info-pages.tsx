import { usePageMeta } from "@/hooks/use-page-meta";

interface InfoPageProps {
  title: string;
  description: string;
  sections: { heading: string; body: string }[];
  path: string;
}

export function InfoPage({ title, description, sections, path }: InfoPageProps) {
  usePageMeta({ title, description, canonicalPath: path });

  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>

      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-base font-bold">{section.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <InfoPage
      path="/a-propos"
      title="À propos de MickaStore"
      description="La boutique malgache de recharges de jeux et de cartes cadeaux."
      sections={[
        {
          heading: "Notre mission",
          body: "MickaStore simplifie l'achat de diamants, UC et cartes cadeaux pour les joueurs malgaches. Nous proposons des prix clairs, un paiement mobile money local et une livraison rapide, sans compte obligatoire.",
        },
        {
          heading: "Nos engagements",
          body: "Transactions vérifiées par notre équipe, support réactif de 08h à 22h, et remboursement sur le portefeuille en cas de commande non livrée.",
        },
        {
          heading: "Nous contacter",
          body: "Écrivez-nous sur WhatsApp au 034 80 970 30 ou par e-mail à support@mickastore.mg. Nous répondons tous les jours.",
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <InfoPage
      path="/mentions-legales"
      title="Conditions d'utilisation"
      description="Les règles applicables à l'utilisation de MickaStore."
      sections={[
        {
          heading: "Commandes",
          body: "Toute commande implique la vérification des informations fournies (ID joueur, zone, montant). Une recharge livrée ne peut pas être annulée.",
        },
        {
          heading: "Paiements",
          body: "Les paiements sont effectués par mobile money vers les numéros officiels affichés sur le site. Conservez toujours la référence de votre transaction.",
        },
        {
          heading: "Remboursements",
          body: "Si une commande ne peut pas être livrée, le montant est remboursé sur votre portefeuille MickaStore dans un délai de 24 heures ouvrées.",
        },
      ]}
    />
  );
}

export function PrivacyPage() {
  return (
    <InfoPage
      path="/confidentialite"
      title="Politique de confidentialité"
      description="Comment MickaStore protège vos données personnelles."
      sections={[
        {
          heading: "Données collectées",
          body: "Nous collectons uniquement les informations nécessaires au traitement de vos commandes : nom, numéro de téléphone, adresse e-mail et identifiants de jeu.",
        },
        {
          heading: "Utilisation",
          body: "Vos données servent à traiter vos commandes, vous notifier de leur statut et améliorer notre service. Elles ne sont jamais revendues.",
        },
        {
          heading: "Conservation et suppression",
          body: "Vous pouvez demander la suppression de votre compte et de vos données en contactant support@mickastore.mg.",
        },
      ]}
    />
  );
}
