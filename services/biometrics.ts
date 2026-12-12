import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PHONE_KEY = 'envelope.biometric.phone';
const PASSWORD_KEY = 'envelope.biometric.password';
const ENABLED_KEY = 'envelope.biometric.enabled';

/** Checks whether the device has biometric hardware (Face ID, Touch ID, fingerprint). */
export async function hasBiometricHardware(): Promise<boolean> {
  try {
    return await LocalAuthentication.hasHardwareAsync();
  } catch {
    return false;
  }
}

/** Checks whether the user has enrolled at least one biometric credential. */
export async function isBiometricEnrolled(): Promise<boolean> {
  try {
    return await LocalAuthentication.isEnrolledAsync();
  } catch {
    return false;
  }
}

/** Prompts the user for biometric authentication. Returns true on success. */
export async function authenticateBiometric(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate to sign in to Envelope',
      fallbackLabel: 'Use passcode',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}

/** Stores the phone and password securely for biometric sign-in. */
export async function storeBiometricCredentials(
  phone: string,
  password: string,
): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(PHONE_KEY, phone),
    SecureStore.setItemAsync(PASSWORD_KEY, password),
    SecureStore.setItemAsync(ENABLED_KEY, '1'),
  ]);
}

/** Retrieves stored biometric credentials. Returns null if none stored. */
export async function getStoredBiometricCredentials(): Promise<{
  phone: string;
  password: string;
} | null> {
  try {
    const [phone, password, enabled] = await Promise.all([
      SecureStore.getItemAsync(PHONE_KEY),
      SecureStore.getItemAsync(PASSWORD_KEY),
      SecureStore.getItemAsync(ENABLED_KEY),
    ]);
    if (!phone || !password || enabled !== '1') return null;
    return { phone, password };
  } catch {
    return null;
  }
}

/**
 * Clears stored biometric credentials. Best-effort: it runs on every sign-out,
 * and secure storage is unavailable on web, so a failure must not block it.
 */
export async function clearBiometricCredentials(): Promise<void> {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(PHONE_KEY),
      SecureStore.deleteItemAsync(PASSWORD_KEY),
      SecureStore.deleteItemAsync(ENABLED_KEY),
    ]);
  } catch {
    // Nothing stored, or no secure storage on this platform.
  }
}

/** Returns whether biometrics are currently enabled. */
export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const enabled = await SecureStore.getItemAsync(ENABLED_KEY);
    return enabled === '1';
  } catch {
    return false;
  }
}
