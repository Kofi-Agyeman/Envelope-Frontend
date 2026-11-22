import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Field, PasswordToggle } from '@/components/Field';
import { KeyboardSafeScrollView } from '@/components/KeyboardSafeScrollView';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { layout, radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { signIn, preferences, biometricAvailable, biometricEnrolled, biometricSignInEnabled, signInWithBiometrics } = useAuth();
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBiometric, setShowBiometric] = useState(false);

  useEffect(() => {
    // Show biometric option when credentials are stored and biometrics are available/enrolled.
    setShowBiometric(biometricAvailable && biometricEnrolled && biometricSignInEnabled);
  }, [biometricAvailable, biometricEnrolled, biometricSignInEnabled]);

  const canSubmit = phone.trim().length >= 10 && password.length >= 4;

  const handleSubmit = useCallback(async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError(null);
    try {
      await signIn({ phone: phone.trim(), password });
      haptics.success();
      // Move the router explicitly. The root navigator also redirects, but
      // leaving an authenticated screen still mounted for a frame is what made
      // the transition feel like it required a restart.
      router.replace(
        preferences.hasSeenOnboarding ? '/(tabs)' : '/onboarding',
      );
    } catch (e) {
      haptics.error();
      setError(
        e instanceof Error
          ? e.message
          : "We couldn't sign you in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [canSubmit, loading, password, phone, preferences.hasSeenOnboarding, router, signIn]);

  const handleBiometricSignIn = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithBiometrics();
      haptics.success();
      router.replace(
        preferences.hasSeenOnboarding ? '/(tabs)' : '/onboarding',
      );
    } catch (e) {
      haptics.error();
      setError(
        e instanceof Error
          ? e.message
          : 'Biometric sign-in failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, [loading, preferences.hasSeenOnboarding, router, signInWithBiometrics]);

  return (
    <KeyboardSafeScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeIn.duration(360)}>
        <Logo size={34} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(420)} style={styles.headlineBlock}>
        <Text style={styles.headline} accessibilityRole="header">
          Welcome back
        </Text>
        <Text style={styles.subhead}>
          Sign in to send money with a link. No recipient number needed.
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(440)} style={styles.form}>
        <Field
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          placeholder="024 563 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          prefix="+233"
          testID="login-phone"
        />

        <View>
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry={secure}
            autoComplete="password"
            onSubmitEditing={handleSubmit}
            testID="login-password"
            accessory={
              <PasswordToggle secure={secure} onPress={() => setSecure((s) => !s)} />
            }
          />
          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.forgot}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>
        </View>

        {error ? (
          <Animated.View entering={FadeIn.duration(200)} style={styles.errorBox}>
            <Icon name="alert" size={16} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </Animated.View>
        ) : null}

        {showBiometric && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.biometricRow}>
            <PrimaryButton
              label="Sign in with Face ID / Fingerprint"
              icon={<Icon name="fingerprint" size={18} color={colors.onPrimary} />}
              onPress={handleBiometricSignIn}
              loading={loading}
              loadingLabel="Authenticating…"
              variant="ghost"
              style={styles.biometricButton}
            />
          </Animated.View>
        )}

        <PrimaryButton
          label="Log in"
          onPress={handleSubmit}
          loading={loading}
          loadingLabel="Signing in…"
          disabled={!canSubmit}
          accessibilityHint="Signs in to your Envelope account"
        />
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>New to Envelope?</Text>
          <Link href="/(auth)/register" asChild>
            <Pressable accessibilityRole="link" hitSlop={8}>
              <Text style={styles.footerLink}>Create an account</Text>
            </Pressable>
          </Link>
        </View>
        <View style={styles.trust}>
          <Icon name="shield" size={14} color={colors.textMuted} />
          <Text style={styles.trustText}>
            Payments are settled through mobile money.
          </Text>
        </View>
      </View>
    </KeyboardSafeScrollView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: layout.screenPadding,
      maxWidth: 440,
      width: '100%',
      alignSelf: 'center',
    },
    headlineBlock: {
      marginTop: spacing.huge,
      gap: spacing.sm,
    },
    headline: {
      ...type.display,
      color: colors.text,
    },
    subhead: {
      ...type.body,
      color: colors.textSecondary,
    },
    form: {
      marginTop: spacing.xxxl,
      gap: spacing.xl,
    },
    forgot: {
      alignSelf: 'flex-end',
      marginTop: spacing.sm,
    },
    forgotText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.errorMuted,
    },
    errorText: {
      ...type.caption,
      color: colors.error,
      flexShrink: 1,
    },
    biometricRow: {
      marginTop: spacing.md,
    },
    biometricButton: {
      alignSelf: 'stretch',
    },
    footer: {
      marginTop: 'auto',
      paddingTop: spacing.huge,
      gap: spacing.lg,
      alignItems: 'center',
    },
    footerRow: {
      flexDirection: 'row',
      gap: spacing.xs + 2,
    },
    footerText: {
      ...type.caption,
      fontFamily: fontFamily.regular,
      color: colors.textSecondary,
    },
    footerLink: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
      textDecorationLine: 'underline',
    },
    trust: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    trustText: {
      ...type.meta,
      color: colors.textMuted,
    },
  });
