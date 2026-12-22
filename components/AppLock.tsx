import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { PopIn, PulseRing, enterUp } from '@/components/motion';
import { fontFamily, type } from '@/constants/typography';
import { spacing } from '@/constants/layout';
import type { Palette } from '@/constants/theme';
import { isBiometricPromptActive } from '@/services/biometrics';
import { useAuth } from '@/store/auth';
import { useTheme, useThemedStyles } from '@/store/theme';
import { haptics } from '@/utils/haptics';

/**
 * Covers the whole app while the biometric lock is up. It sits under the intro
 * animation and waits for it (`deferPrompt`) before asking, so the system
 * prompt does not land on top of the logo.
 */
export function AppLock({ deferPrompt }: { deferPrompt: boolean }) {
  const { locked } = useAuth();
  if (!locked) return null;
  return <LockScreen deferPrompt={deferPrompt} />;
}

function LockScreen({ deferPrompt }: { deferPrompt: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { unlock, signOut, profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const asking = useRef(false);
  const shake = useSharedValue(0);

  const firstName = profile?.fullName?.trim().split(/\s+/)[0] ?? '';

  const tryUnlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    setBusy(true);
    setFailed(false);
    const ok = await unlock();
    asking.current = false;
    if (ok) {
      haptics.success();
      return;
    }
    setBusy(false);
    setFailed(true);
    haptics.error();
    shake.set(
      withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 70 }),
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  }, [shake, unlock]);

  const tryUnlockRef = useRef(tryUnlock);
  useEffect(() => {
    tryUnlockRef.current = tryUnlock;
  }, [tryUnlock]);

  // Ask straight away whenever the lock is in front of the user: on opening,
  // and on coming back to the app. A prompt that has only just closed (the
  // user cancelled, or the PIN screen handed back) is not reopened by itself.
  useEffect(() => {
    if (deferPrompt) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ask = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (AppState.currentState !== 'active' || isBiometricPromptActive()) return;
        void tryUnlockRef.current();
      }, 350);
    };
    ask();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') ask();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [deferPrompt]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(220)}
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }]}
      accessibilityViewIsModal
    >
      <View style={styles.center}>
        <PopIn from={0.6}>
          <LogoMark size={64} />
        </PopIn>
        <Animated.Text entering={enterUp(1, 120)} style={styles.title}>
          {firstName ? `Welcome back, ${firstName}` : 'Envelope is locked'}
        </Animated.Text>
        <Animated.Text entering={enterUp(2, 120)} style={styles.body}>
          Unlock with your fingerprint or face to see your balance and envelopes.
        </Animated.Text>

        <Animated.View entering={enterUp(3, 120)} style={styles.unlockWrap}>
          <View style={styles.ringBox} pointerEvents="none">
            <PulseRing size={132} color={failed ? colors.error : colors.primary} />
            <PulseRing size={132} color={failed ? colors.error : colors.primary} delay={700} />
          </View>
          <Animated.View style={shakeStyle}>
            <Pressable
              onPress={() => void tryUnlock()}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Unlock with biometrics"
              testID="app-unlock"
              style={({ pressed }) => [
                styles.unlockButton,
                failed && styles.unlockButtonFailed,
                pressed && styles.unlockButtonPressed,
              ]}
            >
              <Icon
                name="fingerprint"
                size={40}
                color={failed ? colors.error : colors.text}
              />
            </Pressable>
          </Animated.View>
          <Text style={[styles.hint, failed && styles.hintFailed]}>
            {busy ? 'Waiting for you…' : failed ? 'Not unlocked. Tap to try again.' : 'Tap to unlock'}
          </Text>
        </Animated.View>
      </View>

      <Pressable
        onPress={() => void signOut()}
        hitSlop={10}
        accessibilityRole="button"
        style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.signOutText}>
          Not you? <Text style={styles.signOutStrong}>Log out</Text>
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    root: {
      ...StyleSheet.absoluteFill,
      zIndex: 90,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      maxWidth: 360,
    },
    title: {
      ...type.title,
      fontFamily: fontFamily.bold,
      color: colors.text,
      textAlign: 'center',
      marginTop: spacing.xl,
    },
    body: {
      ...type.body,
      color: colors.textSecondary,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    unlockWrap: {
      alignItems: 'center',
      marginTop: spacing.xxl,
    },
    ringBox: {
      position: 'absolute',
      top: 0,
      width: 96,
      height: 96,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unlockButton: {
      width: 96,
      height: 96,
      borderRadius: 48,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primaryMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    unlockButtonFailed: {
      borderColor: colors.error,
    },
    unlockButtonPressed: {
      transform: [{ scale: 0.96 }],
    },
    hint: {
      ...type.caption,
      color: colors.textMuted,
      marginTop: spacing.lg,
    },
    hintFailed: {
      color: colors.error,
    },
    signOut: {
      paddingVertical: spacing.sm,
    },
    signOutText: {
      ...type.caption,
      color: colors.textSecondary,
    },
    signOutStrong: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
  });
