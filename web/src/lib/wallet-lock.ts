/**
 * Verrouillage local du portefeuille (côté navigateur).
 * - PIN à 5 chiffres, hashé en SHA-256 et stocké en localStorage.
 * - Empreinte/Face ID via WebAuthn (authentificateur de plateforme) quand dispo.
 *
 * Ce n'est pas une sécurité serveur : il protège l'accès à l'écran sur l'appareil.
 */

const PIN_KEY = "mickastore.wallet.pinHash.v1";
const WEBAUTHN_KEY = "mickastore.wallet.webauthn.credentialId.v1";

function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToBuf(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return bufToBase64(hash);
}

export function hasWalletPin(): boolean {
  return Boolean(localStorage.getItem(PIN_KEY));
}

export async function setWalletPin(pin: string): Promise<void> {
  localStorage.setItem(PIN_KEY, await sha256(pin));
}

export async function verifyWalletPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_KEY);
  if (!stored) return false;
  return stored === (await sha256(pin));
}

export function clearWalletPin(): void {
  localStorage.removeItem(PIN_KEY);
}

export function hasWalletBiometric(): boolean {
  return Boolean(localStorage.getItem(WEBAUTHN_KEY));
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (!window.PublicKeyCredential || !window.isSecureContext) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerWalletBiometric(userLabel: string): Promise<void> {
  if (!window.PublicKeyCredential) throw new Error("WebAuthn indisponible.");
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "MickaStore" },
      user: {
        id: userId,
        name: userLabel,
        displayName: userLabel,
      },
      pubKeyCredParams: [
        { alg: -7, type: "public-key" },
        { alg: -257, type: "public-key" },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred",
      },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error("Aucune empreinte enregistrée.");
  localStorage.setItem(WEBAUTHN_KEY, bufToBase64(credential.rawId));
}

export async function verifyWalletBiometric(): Promise<boolean> {
  const stored = localStorage.getItem(WEBAUTHN_KEY);
  if (!stored || !window.PublicKeyCredential) return false;
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: base64ToBuf(stored),
          type: "public-key",
          transports: ["internal"],
        },
      ],
      userVerification: "required",
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  return Boolean(assertion);
}

export function clearWalletBiometric(): void {
  localStorage.removeItem(WEBAUTHN_KEY);
}
