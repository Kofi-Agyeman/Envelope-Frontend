import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Field, PasswordToggle } from '@/components/Field';
import { FormBody, FormHeader, FormScreen } from '@/components/FormScreen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { InlineAlert, TopBar } from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

function scorePassword(password: string): number {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  return Math.min(score, 4);
}

const PASSWORD_LABELS = ['Too short', 'Weak', 'Okay', 'Strong', 'Very strong'];
const passwordColor = (score: number, colors: Palette) =>
  [colors.error, colors.error, colors.warning, colors.success, colors.success][
    Math.min(score, 4)
  ];

export default function RegisterScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => scorePassword(password), [password]);

  // Email is optional on the wire (`EmailStr | None`), so a blank field is
  // valid; a non-blank field must still look like an address.
  const emailValid = email.trim().length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const errors = {
    fullName: fullName.trim().length >= 2 ? null : 'Enter your full name.',
    phone: phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a 10-digit phone number.',
    email: emailValid ? null : 'Enter a valid email address, or leave it blank.',
    password: password.length >= 6 ? null : 'Use at least 6 characters.',
    confirm:
      confirm.length === 0
        ? 'Re-enter your password.'
        : password !== confirm
          ? 'Passwords do not match.'
          : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  // Field errors appear after the first submit attempt, except for the ones
  // that are only useful live (a typo'd email, a mismatched confirmation).
  const show = (key: keyof typeof errors) => {
    if (submitted) return errors[key];
    if (key === 'email' && email.length > 0) return errors.email;
    if (key === 'confirm' && confirm.length > 0) return errors.confirm;
    return null;
  };

  const handleSubmit = useCallback(async () => {
    if (loading) return;
    setSubmitted(true);
    if (hasErrors) {
      haptics.error();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await signUp({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        confirmPassword: confirm,
      });
      haptics.success();
      // Leave the auth tree explicitly so the router lands inside the
      // signed-in stack immediately.
      router.replace('/onboarding');
    } catch (e) {
      haptics.error();
      setError(e instanceof Error ? e.message : "We couldn't create your account.");
    } finally {
      setLoading(false);
    }
  }, [confirm, email, fullName, hasErrors, loading, password, phone, router, signUp]);

  return (
    <FormScreen
      top={
        <TopBar
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
          style={styles.topBar}
        />
      }
      footer={
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Link href="/(auth)/login" asChild>
            <Pressable accessibilityRole="link" hitSlop={8}>
              <Text style={styles.footerLink}>Log in</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <FormHeader
        title="Create your account"
        subtitle="Send money with a link in under a minute. Your phone number signs you in."
        style={styles.header}
      />

      <FormBody>
        <Field
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Kofi Agyeman"
          autoComplete="name"
          autoCapitalize="words"
          error={show('fullName')}
          testID="register-name"
        />
        <Field
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          placeholder="024 563 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          hint="Recipients never see your number."
          error={show('phone')}
          testID="register-phone"
        />
        <Field
          label="Email"
          labelAside="Optional"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoComplete="email"
          hint="Used to reset your password."
          error={show('email')}
          testID="register-email"
        />

        <View style={styles.passwordBlock}>
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            secureTextEntry={secure}
            autoComplete="new-password"
            error={show('password')}
            testID="register-password"
            accessory={
              <PasswordToggle secure={secure} onPress={() => setSecure((s) => !s)} />
            }
          />
          {password.length > 0 ? (
            <View
              style={styles.strengthRow}
              accessible
              accessibilityLabel={`Password strength: ${PASSWORD_LABELS[strength]}`}
            >
              <View style={styles.strengthBars}>
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.strengthBar,
                      {
                        backgroundColor:
                          i < strength ? passwordColor(strength, colors) : colors.border,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.strengthLabel, { color: passwordColor(strength, colors) }]}>
                {PASSWORD_LABELS[strength]}
              </Text>
            </View>
          ) : null}
        </View>

        <Field
          label="Confirm password"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Repeat your password"
          secureTextEntry={secure}
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          error={show('confirm')}
          testID="register-confirm"
        />

        {error ? <InlineAlert tone="error" message={error} /> : null}

        <View style={styles.submitBlock}>
          <PrimaryButton
            label="Create account"
            onPress={handleSubmit}
            loading={loading}
            loadingLabel="Creating account…"
          />
          <Text style={styles.legal}>
            By continuing you agree to the Envelope Terms of Service and Privacy Policy.
          </Text>
        </View>
      </FormBody>
    </FormScreen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    topBar: {
      marginBottom: 0,
    },
    header: {
      marginTop: spacing.lg,
    },
    passwordBlock: {
      gap: spacing.sm,
    },
    strengthRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    strengthBars: {
      flexDirection: 'row',
      gap: spacing.xs,
      flex: 1,
    },
    strengthBar: {
      flex: 1,
      height: 4,
      borderRadius: 2,
    },
    strengthLabel: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      minWidth: 70,
      textAlign: 'right',
    },
    submitBlock: {
      gap: spacing.md,
      marginTop: spacing.xs,
    },
    legal: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'center',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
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
  });
