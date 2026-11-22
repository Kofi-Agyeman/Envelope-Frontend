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

const PREFS_KEY = 'envelope.preferences';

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

  // The boot restore below is async. If the user signs in or signs up while it
  // is still awaiting storage, its result is stale and must not overwrite the
  // session that has just been established.
  const settled = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [session, prefsRaw] = await Promise.all([
          authService.restoreSession(),
          AsyncStorage.getItem(PREFS_KEY),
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
      const enabled = await isBiometricEnabled();
      setBiometricSignInEnabled(enabled);
    })();
    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback((session: AuthSession) => {
    settled.current = true;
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
        await storeBiometricCredentials(payload.phone, payload.password).catch(() => {});
      }
    },
    [applySession, biometricSignInEnabled],
  );

  const signInWithBiometrics = useCallback(async () => {
    const stored = await getStoredBiometricCredentials();
    if (!stored) throw new Error('No biometric credentials stored.');
    const ok = await authenticateBiometric();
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
      // Prompt once to confirm the user wants to store credentials.
      const ok = await authenticateBiometric();
      if (!ok) {
        setBiometricSignInEnabled(false);
        throw new Error('Biometric authentication failed.');
      }
    } else {
      await clearBiometricCredentials();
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
    setProfile(null);
    setToken(null);
    setStatus('signed-out');
    setBiometricSignInEnabled(false);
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
