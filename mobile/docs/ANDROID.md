# Build et mise à jour de l'APK Android

L'APK est construit **localement** (pas besoin d'EAS payant). La même clé de
signature doit être réutilisée à chaque version, sinon Android refuse la mise à
jour et impose une désinstallation.

## Pré-requis

- JDK 17 (`java -version`)
- Android SDK (`ANDROID_HOME=~/Android/Sdk`)
- NDK `27.1.12297006`, build-tools `37.0.0`, CMake `3.22.1`

Installation des composants SDK si besoin :

```bash
sdkmanager --sdk_root="$ANDROID_HOME" \
  "ndk;27.1.12297006" "build-tools;37.0.0" "cmake;3.22.1" "platforms;android-37.0"
```

## Clé de signature (à sauvegarder !)

Le dépôt ignore `mobile/keys/`. Générez la clé une seule fois :

```bash
cd mobile
mkdir -p keys
keytool -genkeypair -v \
  -keystore keys/mickastore-release.keystore \
  -alias mickastore -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=MickaStore, OU=Mobile, O=MickaStore, L=Antananarivo, C=MG"

# mots de passe lus par scripts/configure-signing.mjs
printf 'storeFile=keys/mickastore-release.keystore\nstorePassword=%s\nkeyAlias=mickastore\nkeyPassword=%s\n' \
  "$PASSWORD" "$PASSWORD" > keys/keystore.properties
```

⚠️ Sauvegardez `mickastore-release.keystore` et `keystore.properties` hors du
dépôt (gestionnaire de secrets, disque chiffré). Sans cette clé, aucune mise à
jour ne pourra être installée par-dessus l'application existante.

## Construire

```bash
cd mobile
npm run build:apk
```

Le script :

1. lance `expo prebuild --platform android --clean` (dossier `android/` généré,
   jamais versionné) ;
2. copie la clé et injecte la configuration de signature release
   (`scripts/configure-signing.mjs`) ;
3. exécute `./gradlew assembleRelease` pour `arm64-v8a` + `armeabi-v7a`
   (APK ~51 Mo ; override possible via `MICKASTORE_ANDROID_ARCHS`) ;
4. copie l'APK signé dans `mobile/dist/mickastore.apk`.

## Publier une mise à jour

1. Incrémenter **`expo.android.versionCode`** et `expo.version` dans `app.json`.
2. `npm run build:apk`, puis tester l'APK sur un appareil.
3. Publier `mobile/dist/mickastore.apk` sur le site : copier le fichier dans
   `web/public/app/mickastore.apk` (le binaire est ignoré par git, il est
   publié avec le build). La page `/application` du site sert de page de
   téléchargement.
4. Mettre à jour le manifeste `latest.json` (même dossier) :

```json
{
  "versionName": "1.0.1",
  "versionCode": 2,
  "apkUrl": "/app/mickastore.apk",
  "notes": "Corrections et nouvelle offre Free Fire.",
  "mandatory": false,
  "publishedAt": "2026-05-01T10:00:00.000Z"
}
```

L'application lit `EXPO_PUBLIC_UPDATE_MANIFEST_URL` au démarrage (par défaut
`https://mickastore.mg/app/latest.json`). Si `versionCode` est supérieur à la
version installée (`expo-application`), une alerte propose le téléchargement
complet de l'APK via le navigateur.

> Le manifeste doit rester accessible **sans authentification** et en HTTPS.

## Notes

- `android/` et `ios/` sont générés par Expo (Continuous Native Generation) :
  ne pas les éditer à la main, toute personnalisation passe par `app.json` ou un
  config plugin.
- Le build release utilise Hermes ; R8/minification est désactivé par défaut.
- Les preuves de paiement ne passent pas par Firebase Storage (Blaze requis) :
  elles sont stockées dans Firestore (`proofs/{orderId}`).
