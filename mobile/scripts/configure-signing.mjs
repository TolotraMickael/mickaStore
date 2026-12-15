// Injecte la configuration de signature release dans le projet Android généré
// par `expo prebuild`. Le dossier android/ est régénéré à chaque build, donc ce
// script est rejoué automatiquement par scripts/build-android.sh.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gradlePath = join(root, "android", "app", "build.gradle");
const keystoreDir = join(root, "keys");

if (!existsSync(gradlePath)) {
  console.error("android/app/build.gradle introuvable : lancez expo prebuild.");
  process.exit(1);
}

const properties = Object.fromEntries(
  readFileSync(join(keystoreDir, "keystore.properties"), "utf8")
    .split("\n")
    .filter((line) => line.includes("="))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

if (!properties.storePassword || !properties.keyPassword) {
  console.error("keys/keystore.properties incomplet.");
  process.exit(1);
}

const gradleProperties = [
  "storeFileName=mickastore-release.keystore",
  `storePassword=${properties.storePassword}`,
  `keyAlias=${properties.keyAlias ?? "mickastore"}`,
  `keyPassword=${properties.keyPassword}`,
  "",
].join("\n");
writeFileSync(join(root, "android", "keystore.properties"), gradleProperties);

copyFileSync(
  join(keystoreDir, "mickastore-release.keystore"),
  join(root, "android", "app", "mickastore-release.keystore"),
);

let gradle = readFileSync(gradlePath, "utf8");

const jscLine = gradle
  .split("\n")
  .find((line) => line.trimStart().startsWith("def jscFlavor ="));
if (!jscLine) {
  console.error("Ligne jscFlavor introuvable dans build.gradle.");
  process.exit(1);
}

const keystoreLoader = `${jscLine}
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file("keystore.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}`;

if (!gradle.includes("keystoreProperties.load")) {
  gradle = gradle.replace(jscLine, keystoreLoader);
}

const debugSigning = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }`;

const releaseSigning = `${debugSigning}
        release {
            storeFile file(keystoreProperties['storeFileName'] ?: 'mickastore-release.keystore')
            storePassword keystoreProperties['storePassword']
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
        }`;

if (!gradle.includes("signingConfigs.release")) {
  if (!gradle.includes(debugSigning)) {
    console.error("Bloc signingConfigs.debug introuvable dans build.gradle.");
    process.exit(1);
  }
  gradle = gradle.replace(debugSigning, releaseSigning);
}

const releaseDebug = `        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug`;
const releaseReal = `        release {
            signingConfig signingConfigs.release`;

if (gradle.includes(releaseDebug)) {
  gradle = gradle.replace(releaseDebug, releaseReal);
} else if (!gradle.includes("signingConfig signingConfigs.release")) {
  console.error("BuildType release introuvable dans build.gradle.");
  process.exit(1);
}

writeFileSync(gradlePath, gradle);
console.log("Signature release configurée.");
