# MickaStore — nouvelle interface web (React)

Application React (Vite + TypeScript strict + Tailwind + shadcn/ui) qui remplace
progressivement l'interface vanilla JS de la racine du dépôt.

> L'ancien site reste en production pendant la migration. Chaque écran est
> basculé vers `web/` après validation. Voir « Stratégie de migration ».

## Stack

| Brique | Choix |
| --- | --- |
| Build | Vite 6 |
| UI | React 18, TypeScript strict, Tailwind CSS 3, shadcn/ui (Radix) |
| Données | TanStack Query 5 |
| État global | Zustand (auth, panier, thème, UI) |
| Routing | React Router 7 (`createBrowserRouter`) |
| Backend | Firebase (Auth, Firestore) + API serveur MickaStore |
| i18n | i18next + react-i18next (FR / MG / EN) |
| PWA | vite-plugin-pwa (auto-update) |
| Support | Crisp (optionnel) |
| Analytics | Umami Cloud (optionnel) |

## Démarrage

```bash
cd web
cp .env.example .env.local   # renseigner les clés Firebase (facultatif)
npm install
npm run dev                  # http://localhost:5173
```

Sans `.env.local`, l'application tourne en **mode démo** : catalogue local dans
`src/data/catalog.ts`, auth désactivée, panier via `localStorage`.

### Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement |
| `npm run check` | TypeScript strict (`tsc -b`) |
| `npm run build` | typecheck + build PWA dans `dist/` |
| `npm run preview` | prévisualiser le build |
| `npm run seed` | importer le catalogue dans Firestore |
| `npm run probe` | diagnostic Firebase (catalogue, auth, règles) |

## Configuration Firebase (client)

1. Créer le projet sur <https://console.firebase.google.com>.
2. Ajouter une application Web, puis copier les valeurs du SDK dans
   `web/.env.local` (voir `.env.example`).

Les règles Firestore/Storage et les fonctions serveur sont maintenues dans `../server/`.

3. **Authentication** : activer *E-mail/Mot de passe* et *Google*. Ajouter les
   domaines autorisés (`localhost`, domaine de production).
4. **Firestore** : créer la base (mode production), puis déployer les règles et

   ```bash
   npm i -g firebase-tools   # une fois
   cd web
   firebase use --add        # sélectionner le projet
   ```

5. *(Facultatif)* **Storage** : les preuves fonctionnent sans Cloud Storage
   (stockage dans Firestore). Si le forfait Blaze est activé plus tard, créer le
   `proofs/{uid}/…`.

6. **Importer le catalogue** (compte de service requis) : télécharger la clé
   JSON depuis Console → Paramètres du projet → Comptes de service, la placer
   npm run seed
   ```

7. **Hébergement** (recommandé, aligné avec Firebase) :

   ```bash
   npm run build
   firebase deploy --only hosting
   ```

> ⚠️ **Cloud Functions nécessitent le plan Blaze** (carte bancaire requise,
> quotas gratuits inclus). Les règles Firestore, Auth et Hosting restent sur le
> plan gratuit Spark. Les fonctions de paiement/portefeuille seront ajoutées en
> phase 2 (voir « Roadmap »).

## Modèle de données Firestore

| Collection | Contenu | Écriture |
| --- | --- | --- |
| `games/{id}` | jeux et cartes cadeaux (nom, image, champs joueur, ordre) | admin |
| `products/{id}` | montants et prix (`gameId`, `priceAr`, `oldPriceAr`) | admin |
| `users/{uid}` | profil, `role` (`client`/`admin`), `balanceAr` | utilisateur (hors rôle/solde), admin |
| `orders/{id}` | commande complète (contact, opérateur, preuve, timeline) | client (création + preuve tant que `pending`) / admin |
| `tracking/{reference}` | projection publique anonyme (articles, statut, timeline) | client (création) / admin (statut) |
| `proofs/{orderId}` | capture de paiement compressée (data URL, < 1 Mio) | client (propriétaire) / admin |
| `walletTransactions/{id}` | mouvements de solde (avant/après) | admin (Cloud Functions quand Blaze) |
| `notifications/{id}` | notifications in-app/push | serveur |

Les images de jeux sont servies depuis `public/images/` (copie des assets
historiques). Les preuves de paiement sont **compressées dans le navigateur**
(JPEG ≤ 1100 px) et stockées dans `proofs/{orderId}` (data URL), car Firebase
Storage exige désormais le forfait Blaze. Le document de commande ne contient
que la référence `proofs/{orderId}` ; la lecture est réservée au propriétaire et
aux admins.

> Le document `orders` n'est jamais lisible publiquement : le suivi par
> référence utilise la collection `tracking`, qui ne contient ni e-mail, ni
> téléphone, ni référence de transaction, ni preuve.

## Structure

```
web/
# config/règles Firebase côté serveur: voir ../server/firebase
├── public/images, public/icons
└── src/
    ├── app/router.tsx
    ├── components/
    │   ├── auth/auth-dialog.tsx
    │   ├── catalog/game-card.tsx
    │   ├── layout/{app-shell,site-header,bottom-nav,site-footer}.tsx
    │   └── ui/*                     # shadcn/ui (Button, Card, Dialog, Tabs…)
    ├── data/catalog.ts              # catalogue de démo (12 jeux + 7 cartes)
    ├── components/{orders,payment}  # statut/timeline, preuve, formulaire paiement
    ├── hooks/{use-catalog,use-orders,use-page-meta,use-integrations}.ts
    ├── lib/{firebase,catalog-api,orders-api,wallet-api,i18n,format,constants,whatsapp,seo}.ts
    ├── locales/{fr,mg,en}.ts
    ├── pages/{home,game,gift-cards,cart,checkout,wallet,orders,admin,info}
    └── store/{auth,cart,theme,ui}-store.ts
```

## Écrans disponibles (phase 2)

- `/` — accueil ClickDiams-like : hero, catalogue 12 jeux, cartes cadeaux,
  comment ça marche, moyens de paiement, FAQ, CTA.
- `/jeu/:slug` — fiche jeu : montants, champs ID/zone, récapitulatif, achat /
  commande WhatsApp.
- `/cartes-cadeaux` — 7 cartes cadeaux.
- `/panier` — panier persistant (invité accepté).
- `/commander` — commande : coordonnées, opérateur, référence, preuve (option).
- `/commande/:id` — détail + timeline + « Compléter le paiement » tant que la
  commande est en attente, note de livraison, contact WhatsApp.
- `/portefeuille`, `/recharger` — solde, historique avant/après, recharge
  manuelle (validée par un admin).
- `/commandes`, `/suivi` — historique connecté et suivi public par référence
  (sans connexion, via `tracking`).
- `/admin` — connexion Firebase + rôle `admin`, filtres, preuve, actions
  prise en charge / valider (crédit portefeuille idempotent) / rejeter /
  rembourser.
- `/a-propos`, `/mentions-legales`, `/confidentialite`.

### Devenir administrateur

1. Créer le compte via la page de connexion (ou `firebase auth:import`).
2. Dans la console Firestore, passer `users/{uid}.role` à `"admin"`.
3. Se connecter sur `/admin`. Les règles Firestore limitent la validation des
   commandes et l'écriture des soldes à ce rôle.

### Déployer les règles

```bash
cd web
```

que Cloud Storage soit activé dans la console Firebase).

## Stratégie de migration

1. **Phase 1 (fait)** : socle React + accueil + header/footer + fiches jeu +
   panier. L'ancien site reste servi à la racine.
2. **Phase 2 (fait en mode manuel)** : Auth Firebase, commandes + paiement
   manuel avec preuve, portefeuille (recharge validée par admin), suivi public,
   espace admin. Les Cloud Functions (`purchase`, `walletTopup`,
   `submitPayment`, `transfer`) remplaceront la validation admin quand Blaze
   sera activé.
3. **Phase 3** : notifications push (FCM), chat Crisp, avis, SEO (sitemap,
   prérendu léger).
4. **Phase 4** : bascule du domaine vers le nouveau build, puis application
   mobile Expo + APK signé et mises à jour.

## Migration des données Supabase → Firebase

À faire une fois le nouveau socle validé (script à écrire en phase 2) :

1. **Utilisateurs** : exporter `auth.users` (id, email, `encrypted_password`,
   `email_confirmed_at`, `raw_user_meta_data`) depuis Supabase, convertir au
   format `firebase auth:import` (un fichier JSON par tranche de 1 000 comptes) :

   ```bash
   firebase auth:import users.json \
     --hash-algo=BCRYPT --rounds=10 \
     --project mon-projet
   ```

   Supabase (GoTrue) stocke les mots de passe en bcrypt ; les comptes existants
   conservent donc leur mot de passe. Les comptes Google/Firebase OAuth sont
   recréés automatiquement à la première connexion.

2. **Profils / commandes / transactions** : exporter les tables
   (`profiles`, `orders`, `transactions`, `game_accounts`…) en JSON, puis les
   réinjecter dans Firestore avec un script `firebase-admin` (même modèle que
   `../server/scripts/seed-catalog.ts`). Conserver les identifiants Supabase comme champ
   `legacyId` pour la traçabilité.

3. **Preuves de paiement** : télécharger les fichiers du bucket Supabase
   `account-proofs` et les importer dans Firebase Storage (bucket privé), en
   mettant à jour les URLs dans les commandes.

4. **Bascule** : garder Supabase en lecture seule, vérifier les soldes et
   l'historique, puis désactiver l'ancien site. Ne jamais supprimer les données
   Supabase avant validation complète.

## Points de vigilance

- Ne jamais exposer de clé `service_role`/compte de service côté client.
- `balanceAr` et les commandes ne doivent être modifiés que par des Cloud
  Functions (règles Firestore restrictives ; en attendant Blaze, seul un admin
  peut écrire `walletTransactions` et modifier une commande).
- Le suivi public d'une commande repose sur `tracking/{reference}` : ne jamais
  y écrire d'e-mail, téléphone, référence de transaction ou preuve.
- Un document Firestore est limité à 1 Mio : `compressProof()` vise < 650 K
  caractères de data URL, l'écriture est refusée au-delà de 900 K par les règles.
- La création de commande et du document `tracking` se fait dans un même
  `writeBatch` ; les deux règles Firestore sont évaluées séparément.
- Supabase reste en lecture seule pendant la transition, le temps de migrer
  les données (utilisateurs et historique).
