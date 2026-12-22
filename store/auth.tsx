import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { authService, type AuthSession } from '@/services/auth';
import { request } from '@/services/http';
import {
  onSessionExpired,
  onTokensChanged,
  getAccessToken,
} from '@/services/tokenManager';
import {
  hasBiometricHardware,
  isBiometricEnrolled,
  authenticateBiometric,
  storeBiometricCredentials,
  getStoredBiometricCredentials,
  clearBiometricCredentials,
  isBiometricEnabled,
  setBiometricEnabled,
  hasStoredBiometricCredentials,
  isBiometricPromptActive,
} from '@/services/biometrics';
import type {
  ForgotPasswordPayload,
  LoginPayload,
  Profile,
  RegisterPayload,
  TelcoSupport,
  AddNumPayload,
  MeResponse,
} from '@/types';
import type { UserPreferences } from '@/types';
import { profileFromWire } from '@/services/auth';

export const PREFS_KEY = 'envelope.preferences';

/**
 * Coming back within this window (a share sheet, a permission dialog) does not
 * ask again. Anything longer counts as entering the app.
 */
const LOCK_GRACE_MS = 5_000;

/** The lock only applies when the device can actually answer the prompt. */
async function biometricLockOn(): Promise<boolean> {
  const [hardware, enrolled, enabled] = await Promise.all([
    hasBiometricHardware(),
    isBiometricEnrolled(),
    isBiometricEnabled(),
  ]);
  return hardware && enrolled && enabled;
}

export const defaultPreferences: UserPreferences = {
  hideBalance: false,
  biometricsEnabled: false,
  pushNotifications: true,
  hapticFeedback: true,
  hasSeenOnboarding: false,
};

type AuthState = {
  status: 'loading' | 'signed-out' | 'signed-in';
  profile: Profile | null;
  token: string | null;
  preferences: UserPreferences;
  /** Currently selected telco for theming and operations */
  selectedTelco: TelcoSupport | null;
  /** Whether the device has biometric hardware available */
  biometricAvailable: boolean;
  /** Whether biometrics are enrolled on this device */
  biometricEnrolled: boolean;
  /** Whether biometric sign-in is currently enabled for this account */
  biometricSignInEnabled: boolean;
  /** A phone and password are saved, so the sign-in screen can offer biometrics. */
  biometricLoginReady: boolean;
  /** Signed in, but the biometric lock is up and the app is hidden behind it. */
  locked: boolean;
  /** Prompts for Face ID or a fingerprint; resolves true once unlocked. */
  unlock: () => Promise<boolean>;
  signIn: (payload: LoginPayload) => Promise<void>;
  signInWithBiometrics: () => Promise<void>;
  signUp: (payload: RegisterPayload) => Promise<void>;
  forgotPassword: (payload: ForgotPasswordPayload) => Promise<void>;
  addNumber: (payload: AddNumPayload) => Promise<void>;
  setSelectedTelco: (telco: TelcoSupport) => void;
  toggleBiometrics: (enabled: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  completeOnboarding: () => void;
  setPreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K],
  ) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [preferences, setPreferences] =
    useState<UserPreferences>(defaultPreferences);
  const [selectedTelco, setSelectedTelcoState] = useState<TelcoSupport | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnrolled, setBiometricEnrolled] = useState(false);
  const [biometricSignInEnabled, setBiometricSignInEnabled] = useState(false);
  const [biometricLoginReady, setBiometricLoginReady] = useState(false);
  const [locked, setLocked] = useState(false);

  // The boot restore below is async. If the user signs in or signs up while it
  // is still awaiting storage, its result is stale and must not overwrite the
  // session that has just been established.
  const settled = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [session, prefsRaw, lockOn] = await Promise.all([
          authService.restoreSession(),
          AsyncStorage.getItem(PREFS_KEY),
          biometricLockOn(),
        ]);
        if (!active) return;
        if (prefsRaw) {
          try {
            setPreferences({ ...defaultPreferences, ...JSON.parse(prefsRaw) });
          } catch {
            // Ignore malformed preference storage.
          }
        }
        if (settled.current) return;
        if (session) {
          // Opening the app with a saved session: hide it until unlocked.
          if (lockOn) setLocked(true);
          setProfile(session.profile);
          setToken(session.tokens.accessToken);
          setStatus('signed-in');
          if (session.profile.selectedTelco) {
            setSelectedTelcoState(session.profile.selectedTelco);
          }
        } else {
          setStatus('signed-out');
        }
      } catch {
        if (active && !settled.current) setStatus('signed-out');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Check biometric hardware availability on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      const [hw, enrolled] = await Promise.all([
        hasBiometricHardware(),
        isBiometricEnrolled(),
      ]);
      if (!active) return;
      setBiometricAvailable(hw);
      setBiometricEnrolled(enrolled);
      const [enabled, saved] = await Promise.all([
        isBiometricEnabled(),
        hasStoredBiometricCredentials(),
      ]);
      if (!active) return;
      setBiometricSignInEnabled(enabled);
      setBiometricLoginReady(saved);
    })();
    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback((session: AuthSession) => {
    settled.current = true;
    setLocked(false);
    setProfile(session.profile);
    setToken(session.tokens.accessToken);
    setStatus('signed-in');
  }, []);

  // A background refresh swaps the access token underneath us; keep the store
  // in step so later requests use the fresh one. A failed refresh means the
  // session is unrecoverable, so drop straight back to signed-out.
  useEffect(
    () =>
      onSessionExpired(() => {
        void authService.logout().finally(() => {
          setLocked(false);
          setProfile(null);
          setToken(null);
          setStatus('signed-out');
        });
      }),
    [],
  );

  useEffect(
    () =>
      onTokensChanged((next) => {
        setToken(next.accessToken);
      }),
    [],
  );

  const signIn = useCallback(
    async (payload: LoginPayload) => {
      const session = await authService.login(payload);
      applySession(session);
      // If biometrics are enabled, store credentials for future biometric sign-in.
      if (biometricSignInEnabled) {
        await storeBiometricCredentials(payload.phone, payload.password)
          .then(() => setBiometricLoginReady(true))
          .catch(() => {});
      }
    },
    [applySession, biometricSignInEnabled],
  );

  const signInWithBiometrics = useCallback(async () => {
    const stored = await getStoredBiometricCredentials();
    if (!stored) throw new Error('Sign in with your password once to use biometrics here.');
    const ok = await authenticateBiometric('Sign in to Envelope');
    if (!ok) throw new Error('Biometric authentication failed.');
    await signIn({ phone: stored.phone, password: stored.password });
  }, [signIn]);

  const toggleBiometrics = useCallback(async (enabled: boolean) => {
    if (enabled && !biometricAvailable) {
      throw new Error('This device does not support biometric authentication.');
    }
    if (enabled) {
      const enrolled = await isBiometricEnrolled();
      if (!enrolled) {
        throw new Error('No biometric credentials enrolled on this device.');
      }
    }
    setBiometricSignInEnabled(enabled);
    if (enabled) {
      // Prove it works before relying on it to open the app.
      const ok = await authenticateBiometric('Turn on biometric lock');
      if (!ok) {
        setBiometricSignInEnabled(false);
        throw new Error('Biometric authentication failed.');
      }
      try {
        await setBiometricEnabled();
      } catch {
        setBiometricSignInEnabled(false);
        throw new Error("We couldn't save this setting on your device.");
      }
    } else {
      await clearBiometricCredentials();
      setBiometricLoginReady(false);
      setLocked(false);
    }
  }, [biometricAvailable]);

  const signUp = useCallback(
    async (payload: RegisterPayload) => {
      const session = await authService.register(payload);
      applySession(session);
    },
    [applySession],
  );

  const addNumber = useCallback(
    async (payload: AddNumPayload) => {
      await authService.addNumber(payload);
      // Refresh profile to get updated phone numbers
      const accessToken = await getAccessToken();
      if (accessToken) {
        try {
          const me = await request<MeResponse>('/users/me', { token: accessToken });
          const updatedProfile = profileFromWire(me);
          setProfile(updatedProfile);
          await authService.updateProfile(updatedProfile);
          if (updatedProfile.selectedTelco) {
            setSelectedTelcoState(updatedProfile.selectedTelco);
          }
        } catch {
          // Ignore refresh errors
        }
      }
    },
    [],
  );

  const setSelectedTelco = useCallback((telco: TelcoSupport) => {
    setSelectedTelcoState(telco);
    // Also update the stored profile
    if (profile) {
      const updated = { ...profile, selectedTelco: telco };
      setProfile(updated);
      authService.updateProfile(updated).catch(() => {});
    }
  }, [profile]);

  const forgotPassword = useCallback(
    async (payload: ForgotPasswordPayload) => {
      await authService.forgotPassword(payload);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await authService.logout();
    await clearBiometricCredentials();
    setLocked(false);
    setProfile(null);
    setToken(null);
    setStatus('signed-out');
    setBiometricSignInEnabled(false);
    setBiometricLoginReady(false);
  }, []);

  const unlock = useCallback(async () => {
    const ok = await authenticateBiometric('Unlock Envelope');
    if (ok) setLocked(false);
    return ok;
  }, []);

  // The AppState listener below is subscribed once; it reads these.
  const lockArmed = useRef(false);
  const lockedNow = useRef(false);
  const lockEnabled = biometricSignInEnabled && biometricAvailable && biometricEnrolled;
  useEffect(() => {
    lockArmed.current = status === 'signed-in' && lockEnabled;
  }, [status, lockEnabled]);
  useEffect(() => {
    lockedNow.current = locked;
  }, [locked]);

  /**
   * Lock as the app leaves, so the app switcher shows the lock screen rather
   * than balances. A quick return (inside the grace window) lifts it again
   * without asking, but only if it was this departure that locked it.
   */
  useEffect(() => {
    let leftAt: number | null = null;
    let lockedByLeaving = false;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') {
        if (!lockArmed.current || isBiometricPromptActive() || leftAt !== null) return;
        leftAt = Date.now();
        lockedByLeaving = !lockedNow.current;
        setLocked(true);
      } else if (next === 'active') {
        if (leftAt === null) return;
        const away = Date.now() - leftAt;
        leftAt = null;
        if (lockedByLeaving && away < LOCK_GRACE_MS) setLocked(false);
        lockedByLeaving = false;
      }
    });
    return () => sub.remove();
  }, []);

  const setPreference = useCallback(
    async <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
      setPreferences((prev) => {
        const next = { ...prev, [key]: value };
        AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
      if (key === 'biometricsEnabled') {
        await toggleBiometrics(value as boolean).catch(() => {
          // Revert on failure
          setPreferences((prev) => ({ ...prev, biometricsEnabled: !value }));
        });
      }
    },
    [toggleBiometrics],
  );

  const completeOnboarding = useCallback(() => {
    setPreference('hasSeenOnboarding', true);
  }, [setPreference]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      profile,
      token,
      preferences,
      selectedTelco,
      biometricAvailable,
      biometricEnrolled,
      biometricSignInEnabled,
      biometricLoginReady,
      locked,
      unlock,
      signIn,
      signInWithBiometrics,
      signUp,
      forgotPassword,
      addNumber,
      setSelectedTelco,
      toggleBiometrics,
      signOut,
      completeOnboarding,
      setPreference,
    }),
    [
      status,
      profile,
      token,
      preferences,
      selectedTelco,
      biometricAvailable,
      biometricEnrolled,
      biometricSignInEnabled,
      biometricLoginReady,
      locked,
      unlock,
      signIn,
      signInWithBiometrics,
      signUp,
      forgotPassword,
      addNumber,
      setSelectedTelco,
      toggleBiometrics,
      signOut,
      completeOnboarding,
      setPreference,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
