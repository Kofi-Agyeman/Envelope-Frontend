import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Field, PasswordToggle } from '@/components/Field';
import { FormBody, FormHeader, FormScreen } from '@/components/FormScreen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { InlineAlert } from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    signIn,
    preferences,
    biometricAvailable,
    biometricEnrolled,
    biometricSignInEnabled,
    signInWithBiometrics,
  } = useAuth();
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);

  // Offered only when this device can do it and the user turned it on.
  const showBiometric = biometricAvailable && biometricEnrolled && biometricSignInEnabled;

  const phoneError =
    phone.replace(/\D/g, '').length >= 10 ? null : 'Enter your 10-digit phone number.';
  const passwordError = password.length >= 4 ? null : 'Enter your password.';

  const handleSubmit = useCallback(async () => {
    if (loading) return;
    setSubmitted(true);
    if (phoneError || passwordError) {
      haptics.error();
      return;
    }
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
  }, [loading, password, passwordError, phone, phoneError, preferences.hasSeenOnboarding, router, signIn]);

  const handleBiometricSignIn = useCallback(async () => {
    if (loading || biometricLoading) return;
    setBiometricLoading(true);
    setError(null);
    try {
      await signInWithBiometrics();
      haptics.success();
      router.replace(preferences.hasSeenOnboarding ? '/(tabs)' : '/onboarding');
    } catch (e) {
      haptics.error();
      setError(e instanceof Error ? e.message : 'Biometric sign-in failed. Please try again.');
    } finally {
      setBiometricLoading(false);
    }
  }, [biometricLoading, loading, preferences.hasSeenOnboarding, router, signInWithBiometrics]);

  return (
    <FormScreen
      top={
        <Animated.View entering={FadeIn.duration(320)} style={styles.brand}>
          <Logo size={34} />
        </Animated.View>
      }
      footer={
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
            <Text style={styles.trustText}>Payments are settled through mobile money.</Text>
          </View>
        </View>
      }
    >
      <FormHeader
        title="Welcome back"
        subtitle="Sign in to send money with a link. No recipient number needed."
        style={styles.header}
      />

      <FormBody>
        <Field
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          placeholder="024 563 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          error={submitted ? phoneError : null}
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
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            error={submitted ? passwordError : null}
            testID="login-password"
            accessory={
              <PasswordToggle secure={secure} onPress={() => setSecure((s) => !s)} />
            }
          />
          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            accessibilityRole="link"
            hitSlop={8}
            style={({ pressed }) => [styles.forgot, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>
        </View>

        {error ? <InlineAlert tone="error" message={error} /> : null}

        <PrimaryButton
          label="Log in"
          onPress={handleSubmit}
          loading={loading}
          loadingLabel="Signing in…"
          disabled={biometricLoading}
          accessibilityHint="Signs in to your Envelope account"
        />

        {showBiometric ? (
          <PrimaryButton
            label="Sign in with Face ID or fingerprint"
            variant="secondary"
            onPress={handleBiometricSignIn}
            loading={biometricLoading}
            loadingLabel="Waiting for confirmation…"
            disabled={loading}
            icon={<Icon name="fingerprint" size={18} color={colors.text} />}
            testID="login-biometric"
          />
        ) : null}
      </FormBody>
    </FormScreen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    brand: {
      marginTop: spacing.lg,
    },
    header: {
      marginTop: spacing.huge,
    },
    forgot: {
      alignSelf: 'flex-end',
      marginTop: spacing.md,
    },
    forgotText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    footer: {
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
