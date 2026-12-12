import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'envelope.telco.cache';

/** Persists the telco used to create an envelope, keyed by its short code. */
export async function saveEnvelopeTelco(code: string, telco: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const cache: Record<string, string> = raw ? JSON.parse(raw) : {};
    cache[code] = telco;
    await AsyncStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Best-effort cache; failure is not fatal.
  }
}

/** Reads the cached telco for an envelope code, if any. */
export async function getEnvelopeTelco(code: string): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const cache: Record<string, string> = JSON.parse(raw);
    return cache[code] ?? null;
  } catch {
    return null;
  }
}
