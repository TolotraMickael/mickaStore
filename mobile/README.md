# MickaStore — application mobile (Expo / React Native)

Application Android (et iOS) qui consomme le **même backend Firebase** que la
nouvelle interface web `web/` : Auth, Firestore, collections `games`,
`products`, `orders`, `proofs`, `tracking`, `walletTransactions`, `users`.

- Expo SDK 58 · React Native 0.88 · React 19 · TypeScript strict
- Expo Router (routes dans `src/app/`)
- Zustand + AsyncStorage (panier, thème, session Firebase)
- Palette `instagram.*` conservée, modes clair / sombre / automatique
- Preuves de paiement compressées en data URL dans `proofs/{orderId}`
  (Cloud Storage n'est pas utilisé : forfait Blaze requis)

## Démarrer

```bash
cd mobile
npm install
cp .env.example .env.local   # puis renseigner les clés Firebase
npm start                    # Expo Go / émulateur
npm run typecheck
```

Sans clés Firebase, l'application démarre en **mode démo** : catalogue local
(12 jeux + cartes cadeaux) et écrans consultables, mais connexion/commande
désactivées.

Variables `EXPO_PUBLIC_*` (voir `.env.example`) :

| Variable | Rôle |
| --- | --- |
| `EXPO_PUBLIC_FIREBASE_*` | configuration du projet Firebase |
| `EXPO_PUBLIC_UPDATE_MANIFEST_URL` | URL du manifeste de mise à jour APK |

## Écrans

| Route | Rôle |
| --- | --- |
| `(tabs)/index` | boutique, recherche, jeux populaires, cartes cadeaux |
| `game/[slug]` | champs joueur, offres, quantité, ajout au panier |
| `(tabs)/cart` | panier persistant, quantités, total |
| `checkout` | récapitulatif + formulaire mobile money + preuve |
| `(tabs)/orders` | historique des commandes et statuts |
| `order/[id]` | détail, timeline, preuve, « Poursuivre le paiement » |
| `(tabs)/wallet` | solde, transactions (avant/après), recharge |
| `topup` | recharge du portefeuille (commande `wallet_topup`) |
| `(tabs)/account` | profil, thème, aide, version, déconnexion |
| `auth` | connexion / inscription / mot de passe oublié |
| `tracking` | suivi public par référence (collection `tracking`) |
| `a-propos` | présentation et contacts |

## Données

- Commandes créées avec `writeBatch` (`orders/{id}` + `tracking/{reference}`).
- Preuve : capture redimensionnée (≤ 1300 px) puis JPEG compressé jusqu'à
  < 650 000 caractères, écrite dans `proofs/{orderId}`.
- Statuts : `pending` → `processing` → `delivered` / `rejected` / `refunded`.
- La validation et le crédit du portefeuille restent **manuels côté admin web**
  tant que les Cloud Functions ne sont pas activées (Blaze).

## Build APK

Voir [docs/ANDROID.md](docs/ANDROID.md). En résumé :

```bash
npm run build:apk   # prebuild + signature + gradle assembleRelease
# → mobile/dist/mickastore.apk
```
