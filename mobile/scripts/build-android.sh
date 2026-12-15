#!/usr/bin/env bash
# Build local d'un APK release signé avec la clé MickaStore.
#
#   mobile/keys/mickastore-release.keystore  (clé unique, NE JAMAIS PERDRE)
#   mobile/keys/keystore.properties          (mots de passe, gitignoré)
#
# La clé doit rester identique à chaque version : Android refuse d'installer
# une mise à jour signée avec une autre clé. Incrémentez `android.versionCode`
# dans app.json avant chaque publication.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f keys/mickastore-release.keystore ] || [ ! -f keys/keystore.properties ]; then
  echo "Clé de signature absente. Générez mobile/keys/ (voir docs/ANDROID.md)." >&2
  exit 1
fi

echo "→ Génération du projet Android (expo prebuild)"
npx expo prebuild --platform android --clean

echo "→ Configuration de la signature release"
cp keys/mickastore-release.keystore android/app/mickastore-release.keystore
node "$(dirname "$0")/configure-signing.mjs"

echo "→ Compilation de l'APK release"
cd android
# APK universel limité aux téléphones réels (arm64 + armv7) : les bibliothèques
# x86/x86_64 ne servent qu'aux émulateurs et alourdissent l'APK (~98 Mo → ~51 Mo).
# Pour tester sur un émulateur x86_64 : MICKASTORE_ANDROID_ARCHS=x86_64 npm run build:apk
ARCHS="${MICKASTORE_ANDROID_ARCHS:-arm64-v8a,armeabi-v7a}"
./gradlew assembleRelease -PreactNativeArchitectures="$ARCHS"

cd ..
APK="android/app/build/outputs/apk/release/app-release.apk"
if [ -f "$APK" ]; then
  mkdir -p dist
  cp "$APK" dist/mickastore.apk
  echo "✓ APK : mobile/dist/mickastore.apk ($(du -h dist/mickastore.apk | cut -f1))"
  echo "  Pensez à publier dist/mickastore.apk et app/latest.json."
else
  echo "APK introuvable : vérifiez la sortie Gradle." >&2
  exit 1
fi
