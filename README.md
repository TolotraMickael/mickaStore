# MickaStore

Structure :

```txt
mickaStore/
  mobile/   # app mobile (Expo / React Native)
  web/      # app web (Vite / React)
  server/   # API / fonctions serveur
```

## Règle
- `mobile/` : uniquement code mobile (UI, navigation mobile, intégrations client mobile).
- `web/` : uniquement code web (UI, routing web, intégrations client web).
- `server/` : logique serveur (endpoints/API, fonctions cloud, secrets côté serveur, proxy fournisseur).

## Démarrage rapide

### Web
```bash
cd web
npm install
npm run dev
```

### Server local
```bash
cd server
cp .env.example .env
npm run start
```

### Mobile
```bash
cd mobile
npm install
npm start
```

## Vérification ID joueur
Les apps web/mobile appellent `POST /api/verify-player` (URL configurée via env côté app).
Le serveur fait l'appel réel au fournisseur via `PLAYER_VERIFY_PROVIDER_URL`.
Sans configuration fournisseur, la réponse est `503` (pas de vérification simulée).
