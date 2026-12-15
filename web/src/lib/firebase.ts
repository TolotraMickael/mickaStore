import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFunctions, type Functions } from "firebase/functions";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

/**
 * Firebase n'est initialisé que si la configuration est complète.
 * Sans configuration, l'application fonctionne en mode démo (catalogue local)
 * pour permettre le développement de l'UI sans backend.
 */
export const isFirebaseConfigured = Boolean(
  config.apiKey && config.projectId && config.appId,
);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(config);
  authInstance = getAuth(app);
  dbInstance = getFirestore(app);
  storageInstance = getStorage(app);
  functionsInstance = getFunctions(
    app,
    import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || "europe-west1",
  );
}

export const firebaseApp = app;
export const firebaseAuth = authInstance;
export const firebaseDb = dbInstance;
export const firebaseStorage = storageInstance;
export const firebaseFunctions = functionsInstance;

export function requireDb(): Firestore {
  if (!dbInstance) {
    throw new Error(
      "Firebase n'est pas configuré. Renseignez web/.env.local (voir .env.example).",
    );
  }
  return dbInstance;
}

export function requireAuth(): Auth {
  if (!authInstance) {
    throw new Error(
      "Firebase Auth n'est pas configuré. Renseignez web/.env.local (voir .env.example).",
    );
  }
  return authInstance;
}
