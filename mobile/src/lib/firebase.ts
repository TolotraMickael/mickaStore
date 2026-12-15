import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  type Auth,
  type Persistence,
} from "firebase/auth";
import * as firebaseAuthModule from "firebase/auth";
import { getFirestore, initializeFirestore, type Firestore } from "firebase/firestore";

/**
 * Configuration Firebase de l'application mobile.
 * Les clés sont publiques (règles Firestore/Auth font foi) et fournies via
 * `mobile/.env` avec le préfixe `EXPO_PUBLIC_`.
 */
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  config.apiKey && config.projectId && config.appId,
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(config);
  const withRnPersistence = firebaseAuthModule as unknown as {
    getReactNativePersistence?: (storage: unknown) => Persistence;
  };
  const rnPersistence = withRnPersistence.getReactNativePersistence;
  try {
    auth = rnPersistence
      ? initializeAuth(app, { persistence: rnPersistence(AsyncStorage) })
      : getAuth(app);
  } catch (e) {
    if (String(e).includes("already-initialized")) {
      auth = getAuth(app);
    } else {
      throw e;
    }
  }
  try {
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch (e) {
    if (String(e).includes("already")) {
      db = getFirestore(app);
    } else {
      throw e;
    }
  }
}

export const firebaseApp = app;
export const firebaseAuth = auth;
export const firebaseDb = db;

export function requireAuth(): Auth {
  if (!auth) {
    throw new Error(
      "Firebase n'est pas configuré. Renseignez mobile/.env (voir .env.example).",
    );
  }
  return auth;
}

export function requireDb(): Firestore {
  if (!db) {
    throw new Error(
      "Firebase n'est pas configuré. Renseignez mobile/.env (voir .env.example).",
    );
  }
  return db;
}
