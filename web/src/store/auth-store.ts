import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { create } from "zustand";
import { firebaseAuth, firebaseDb } from "@/lib/firebase";

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string;
  phone: string | null;
  role: "client" | "admin";
  balanceAr: number;
  emailVerified: boolean;
}

type AuthStatus = "loading" | "demo" | "anonymous" | "authenticated";

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  status: AuthStatus;
  initialized: boolean;
  init: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    phone: string,
    password: string,
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

function requireFirebaseAuth() {
  if (!firebaseAuth) {
    throw new Error(
      "Firebase Auth n'est pas configuré. Ajoutez vos clés dans web/.env.local.",
    );
  }
  return firebaseAuth;
}

let unsubscribeProfile: (() => void) | null = null;

function profileFromData(
  uid: string,
  data: Record<string, unknown>,
): UserProfile {
  return {
    uid,
    email: (data.email as string | null) ?? null,
    displayName: (data.displayName as string) ?? "",
    phone: (data.phone as string | null) ?? null,
    role: data.role === "admin" ? "admin" : "client",
    balanceAr: Number(data.balanceAr ?? 0),
    emailVerified: Boolean(data.emailVerified),
  };
}

/** Crée le document `users/{uid}` manquant (ex. première connexion Google). */
async function ensureProfile(user: User): Promise<void> {
  if (!firebaseDb) return;
  const userRef = doc(firebaseDb, "users", user.uid);
  const snapshot = await getDoc(userRef);
  if (snapshot.exists()) return;
  await setDoc(userRef, {
    email: user.email,
    displayName: user.displayName ?? user.email?.split("@")[0] ?? "",
    phone: null,
    role: "client",
    balanceAr: 0,
    emailVerified: user.emailVerified,
    createdAt: serverTimestamp(),
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  status: "loading",
  initialized: false,

  init: () => {
    if (get().initialized) return;
    if (!firebaseAuth) {
      set({ status: "demo", initialized: true });
      return;
    }

    onAuthStateChanged(firebaseAuth, (user) => {
      unsubscribeProfile?.();
      unsubscribeProfile = null;

      if (!user) {
        set({
          user: null,
          profile: null,
          status: "anonymous",
          initialized: true,
        });
        return;
      }

      set({ user, status: "authenticated", initialized: true });

      if (!firebaseDb) return;

      void ensureProfile(user).catch((error: unknown) => {
        console.warn("[auth] Impossible de créer le profil", error);
      });

      // Solde et rôle en temps réel (crédit après validation admin).
      unsubscribeProfile = onSnapshot(
        doc(firebaseDb, "users", user.uid),
        (snapshot) => {
          if (!snapshot.exists()) return;
          if (get().user?.uid !== user.uid) return;
          set({ profile: profileFromData(user.uid, snapshot.data()) });
        },
        (error) => {
          console.warn("[auth] Profil indisponible", error);
        },
      );
    });
  },

  signIn: async (email, password) => {
    await signInWithEmailAndPassword(requireFirebaseAuth(), email, password);
  },

  signUp: async (name, email, phone, password) => {
    const auth = requireFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    await updateProfile(credential.user, { displayName: name });
    if (firebaseDb) {
      await setDoc(doc(firebaseDb, "users", credential.user.uid), {
        email,
        displayName: name,
        phone,
        role: "client",
        balanceAr: 0,
        emailVerified: false,
        createdAt: serverTimestamp(),
      });
    }
    await sendEmailVerification(credential.user, {
      url: `${window.location.origin}/auth/action`,
      handleCodeInApp: false,
    });
  },

  signInWithGoogle: async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(requireFirebaseAuth(), provider);
  },

  resetPassword: async (email) => {
    await sendPasswordResetEmail(requireFirebaseAuth(), email, {
      url: `${window.location.origin}/auth/action`,
      handleCodeInApp: false,
    });
  },

  logout: async () => {
    unsubscribeProfile?.();
    unsubscribeProfile = null;
    if (firebaseAuth) await signOut(firebaseAuth);
    set({
      user: null,
      profile: null,
      status: firebaseAuth ? "anonymous" : "demo",
    });
  },
}));
