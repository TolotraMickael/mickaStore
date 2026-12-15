/**
 * Déploie les règles Firestore et Storage via l'API Firebase Rules en utilisant
 * le compte de service (utile quand la CLI firebase-tools n'est pas installée).
 *
 * Usage : node scripts/deploy-rules.mjs
 */
import { readFileSync } from "node:fs";
import { GoogleAuth } from "google-auth-library";

const key = JSON.parse(
  readFileSync(new URL("../.secrets/service-account.json", import.meta.url), "utf8"),
);
const projectId = key.project_id;

const auth = new GoogleAuth({
  credentials: key,
  scopes: [
    "https://www.googleapis.com/auth/cloud-platform",
    "https://www.googleapis.com/auth/firebase",
  ],
});
const client = await auth.getClient();
const { token } = await client.getAccessToken();

async function api(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${method} ${url} -> ${response.status} ${text}`);
  }
  return text ? JSON.parse(text) : {};
}

async function deployRuleset(rulesFile) {
  const content = readFileSync(new URL(`../${rulesFile}`, import.meta.url), "utf8");
  const ruleset = await api(
    "POST",
    `https://firebaserules.googleapis.com/v1/projects/${projectId}/rulesets`,
    {
      source: { files: [{ name: rulesFile, content }] },
    },
  );
  return ruleset.name;
}

async function setRelease(releaseId, rulesetName) {
  return api(
    "PATCH",
    `https://firebaserules.googleapis.com/v1/projects/${projectId}/releases/${encodeURIComponent(releaseId)}`,
    {
      release: {
        name: `projects/${projectId}/releases/${releaseId}`,
        rulesetName,
      },
    },
  );
}

const firestoreRules = await deployRuleset("firestore.rules");
await setRelease("cloud.firestore", firestoreRules);
console.log("Règles Firestore déployées :", firestoreRules);

try {
  const storageRules = await deployRuleset("storage.rules");
  await setRelease(
    `firebase.storage/${projectId}.firebasestorage.app`,
    storageRules,
  );
  console.log("Règles Storage déployées :", storageRules);
} catch (error) {
  console.warn(
    "Règles Storage non déployées (activez d'abord Cloud Storage dans la console Firebase) :",
    error.message.slice(0, 300),
  );
}
