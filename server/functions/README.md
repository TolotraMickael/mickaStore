# Firebase Functions (MickaStore)

## `verifyPlayerId`

Proxy HTTP pour la vérification réelle d'un ID joueur (sans exposer la clé fournisseur au client).

- Région : `europe-west1`
- Méthode : `POST`
- Body JSON : `{ "gameId": "mlbb", "playerId": "123456", "zoneId": "2015", "serverId": "..." }`
- Réponse succès : `{ "ok": true, "nickname": "NomDuJoueur" }`
- Réponse échec : `{ "ok": false, "message": "..." }`

### Configuration

Copier `.env.example` selon l'environnement Functions (ou configurer les params/variables Firebase), puis définir au minimum :

```bash
PLAYER_VERIFY_PROVIDER_URL=https://votre-fournisseur.example/verify
PLAYER_VERIFY_API_KEY=...
```

Variables optionnelles : `PLAYER_VERIFY_API_KEY_HEADER`, `PLAYER_VERIFY_API_KEY_PREFIX`, `PLAYER_VERIFY_TIMEOUT_MS`, `PLAYER_VERIFY_ALLOWED_ORIGINS`.

### Déploiement (plan Blaze requis)

```bash
cd server/functions
npm install
npm run build
cd ../firebase
firebase deploy --only functions:verifyPlayerId
```

### Côté app

Après déploiement, renseigner l'URL de la fonction :

- `web/.env.local` : `VITE_PLAYER_VERIFY_URL=https://europe-west1-<project>.cloudfunctions.net/verifyPlayerId`
- `mobile/.env.local` : `EXPO_PUBLIC_PLAYER_VERIFY_URL=https://europe-west1-<project>.cloudfunctions.net/verifyPlayerId`

Sans `PLAYER_VERIFY_PROVIDER_URL`, la fonction répond `503` avec un message explicite (pas de pseudo simulé).
