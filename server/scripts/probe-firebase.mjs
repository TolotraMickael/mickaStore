/**
 * Diagnostic Firebase : vérifie l'accès Firestore et l'état des fournisseurs Auth.
 * Usage : node --env-file=.env.local scripts/probe-firebase.mjs
 */
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { collection, getDocs, getFirestore } from "firebase/firestore";

const config = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(config);
const db = getFirestore(app);
const auth = getAuth(app);

const report = {};

try {
  const snapshot = await getDocs(collection(db, "games"));
  report.firestore = { ok: true, games: snapshot.size };
} catch (error) {
  report.firestore = { ok: false, code: error?.code, message: error?.message };
}

try {
  await signInWithEmailAndPassword(auth, "probe-nonexistent@micka-store.vercel.app", "invalid-probe");
  report.auth = { ok: true, unexpected: "connexion réussie" };
} catch (error) {
  report.auth = {
    ok: !["auth/operation-not-allowed", "auth/admin-restricted-operation"].includes(error?.code),
    code: error?.code,
    message: error?.message,
  };
}

console.log(JSON.stringify(report, null, 2));
process.exit(0);
