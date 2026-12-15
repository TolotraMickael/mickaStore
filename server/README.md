# Server MickaStore

Ce dossier contient les parties backend/serveur du projet.

## Contenu
- `server.mjs` : serveur Node local/prod simple (API + sert `web/dist`).
- `verify-player.vercel.mjs` : même handler de vérification au format Vercel (référence).
- `functions/` : Firebase Cloud Functions (option Blaze) pour `verifyPlayerId`.

## API
- `POST /api/verify-player`
  - body: `{ "gameId", "playerId", "zoneId"?, "serverId"? }`
  - réponse: `{ "ok": true, "nickname"?: "..." }` ou `{ "ok": false, "message": "..." }`

La vérification est réelle uniquement si `PLAYER_VERIFY_PROVIDER_URL` est configuré.
Sans configuration fournisseur, l'API renvoie 503 (pas de pseudo simulé).

## Lancer le serveur local
```bash
cd server
cp .env.example .env
npm run start
```
