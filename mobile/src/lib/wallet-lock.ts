import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "mickastore_wallet_pin_hash_v1";

async function hashPin(pin: string): Promise<string> {
  // Simple stable hash fallback for local lock (not a server secret).
  // Uses built-in subtle not available in RN by default; keep deterministic.
  let hash = 2166136261;
  for (let i = 0; i < pin.length; i += 1) {
    hash ^= pin.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a:${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export async function hasWalletPin(): Promise<boolean> {
  const value = await AsyncStorage.getItem(KEY);
  return Boolean(value);
}

export async function setWalletPin(pin: string): Promise<void> {
  const hash = await hashPin(pin);
  await AsyncStorage.setItem(KEY, hash);
}

export async function clearWalletPin(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

export async function verifyWalletPin(pin: string): Promise<boolean> {
  const stored = await AsyncStorage.getItem(KEY);
  if (!stored) return true;
  return (await hashPin(pin)) === stored;
}
