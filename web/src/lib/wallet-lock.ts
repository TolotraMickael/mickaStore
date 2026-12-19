/**
 * Verrouillage local du portefeuille web (côté navigateur).
 * - PIN à 5 chiffres, hashé en SHA-256 et stocké en localStorage.
 * Ce n'est pas une sécurité serveur : il protège l'accès à l'écran sur l'appareil.
 */

const PIN_KEY = "mickastore.wallet.pinHash.v1";

function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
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
