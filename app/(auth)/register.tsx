import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import Animated, {
  FadeInLeft,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Field, PasswordToggle } from '@/components/Field';
import { FormBody, FormHeader, FormScreen } from '@/components/FormScreen';
import {
  GhanaCardPreview,
  formatGhanaCardInput,
  ghanaCardDigits,
  ghanaCardPin,
  isValidGhanaCard,
} from '@/components/GhanaCardPreview';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { InlineAlert, TopBar } from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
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

const STEPS = [
  {
    name: 'Your details',
    title: 'Create your account',
    subtitle: 'Send money with a link in under a minute. Your phone number signs you in.',
  },
  {
    name: 'Ghana Card',
    title: 'Add your Ghana Card',
    subtitle: 'We confirm who you are before money moves. It takes a few seconds.',
  },
  {
    name: 'Password',
    title: 'Secure your account',
    subtitle: 'Choose a password you don’t use anywhere else.',
  },
] as const;

type Step = 0 | 1 | 2;
type FieldKey = 'fullName' | 'phone' | 'email' | 'ghanaCard' | 'password' | 'confirm';

const FIELDS_BY_STEP: Record<Step, FieldKey[]> = {
  0: ['fullName', 'phone', 'email'],
  1: ['ghanaCard'],
  2: ['password', 'confirm'],
};

const STEP_OF: Record<FieldKey, Step> = {
  fullName: 0,
  phone: 0,
  email: 0,
  ghanaCard: 1,
  password: 2,
  confirm: 2,
};

export default function RegisterScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { signUp } = useAuth();

  const [step, setStep] = useState<Step>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ghanaCard, setGhanaCard] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);
  // Steps the user has tried to leave; their field errors become visible.
  const [attempted, setAttempted] = useState<Step[]>([]);
  // Errors the server returned, attached to the field they are about.
  const [serverErrors, setServerErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => scorePassword(password), [password]);

  const errors: Record<FieldKey, string | null> = {
    fullName: fullName.trim().length >= 2 ? null : 'Enter your full name.',
    phone: phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a 10-digit phone number.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? null
      : 'Enter your email address. We use it to reset your password.',
    ghanaCard: isValidGhanaCard(ghanaCard)
      ? null
      : `Enter all 10 digits of your Ghana Card number (${10 - ghanaCardDigits(ghanaCard).length} to go).`,
    password: password.length >= 6 ? null : 'Use at least 6 characters.',
    confirm:
      confirm.length === 0
        ? 'Re-enter your password.'
        : password !== confirm
          ? 'Passwords do not match.'
          : null,
  };

  const show = (key: FieldKey): string | null => {
    if (serverErrors[key]) return serverErrors[key] ?? null;
    if (attempted.includes(STEP_OF[key])) return errors[key];
    if (key === 'confirm' && confirm.length > 0) return errors.confirm;
    return null;
  };

  const stepValid = (s: Step) => FIELDS_BY_STEP[s].every((key) => !errors[key]);

  const clearServerError = (key: FieldKey) => {
    if (serverErrors[key]) setServerErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const goTo = (next: Step) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleBack = () => {
    if (step > 0) {
      haptics.light();
      goTo((step - 1) as Step);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/(auth)/login');
  };

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      await signUp({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        ghanaCard: ghanaCardPin(ghanaCard),
        password,
        confirmPassword: confirm,
      });
      haptics.success();
      // Leave the auth tree explicitly so the router lands inside the
      // signed-in stack immediately.
      router.replace('/onboarding');
    } catch (e) {
      haptics.error();
      const message = e instanceof Error ? e.message : "We couldn't create your account.";
      // Send the user back to the step the problem is on.
      if (/ghana card/i.test(message)) {
        setServerErrors({ ghanaCard: 'That Ghana Card number was not accepted. Check it and try again.' });
        goTo(1);
      } else if (/phone|ghanaian/i.test(message)) {
        setServerErrors({
          phone: /already/i.test(message)
            ? 'An account already uses this number. Log in instead.'
            : 'Use a Ghanaian MTN, Telecel or AT number.',
        });
        goTo(0);
      } else if (/email/i.test(message)) {
        setServerErrors({ email: message });
        goTo(0);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (loading) return;
    if (!attempted.includes(step)) setAttempted((prev) => [...prev, step]);
    if (!stepValid(step) || FIELDS_BY_STEP[step].some((key) => serverErrors[key])) {
      haptics.error();
      return;
    }
    if (step < 2) {
      haptics.light();
      goTo((step + 1) as Step);
      return;
    }
    void submit();
  };

  const enter = direction === 1 ? FadeInRight : FadeInLeft;
  const current = STEPS[step];

  return (
    <FormScreen
      top={<TopBar onBack={handleBack} style={styles.topBar} />}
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
      <StepBar step={step} />

      <Animated.View key={`head-${step}`} entering={enter.springify().damping(20).stiffness(170)}>
        <FormHeader title={current.title} subtitle={current.subtitle} style={styles.header} />
      </Animated.View>

      <Animated.View key={`body-${step}`} entering={enter.delay(60).springify().damping(20).stiffness(170)}>
        <FormBody>
          {step === 0 ? (
            <>
              <Field
                label="Full name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="As it appears on your Ghana Card"
                autoComplete="name"
                autoCapitalize="words"
                error={show('fullName')}
                testID="register-name"
              />
              <Field
                label="Phone number"
                value={phone}
                onChangeText={(v) => {
                  clearServerError('phone');
                  setPhone(v);
                }}
                placeholder="024 563 4567"
                keyboardType="phone-pad"
                autoComplete="tel"
                hint="Recipients never see your number."
                error={show('phone')}
                testID="register-phone"
              />
              <Field
                label="Email"
                value={email}
                onChangeText={(v) => {
                  clearServerError('email');
                  setEmail(v);
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoComplete="email"
                hint="Used to reset your password."
                error={show('email')}
                returnKeyType="next"
                onSubmitEditing={handleContinue}
                testID="register-email"
              />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <GhanaCardPreview name={fullName} value={ghanaCard} />
              <Field
                label="Ghana Card number"
                value={formatGhanaCardInput(ghanaCard)}
                onChangeText={(v) => {
                  clearServerError('ghanaCard');
                  setGhanaCard(ghanaCardDigits(v));
                }}
                prefix="GHA-"
                placeholder="000000000-0"
                keyboardType="number-pad"
                autoComplete="off"
                hint="The Personal ID Number on the front of your card."
                error={show('ghanaCard')}
                returnKeyType="next"
                onSubmitEditing={handleContinue}
                testID="register-ghana-card"
              />
              <View style={styles.privacy}>
                <Icon name="shield" size={16} color={colors.textSecondary} />
                <Text style={styles.privacyText}>
                  Only used to confirm your identity. People you pay never see it.
                </Text>
              </View>
            </>
          ) : null}

          {step === 2 ? (
            <>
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
                        <StrengthBar
                          key={i}
                          filled={i < strength}
                          color={passwordColor(strength, colors)}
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
                onSubmitEditing={handleContinue}
                error={show('confirm')}
                testID="register-confirm"
              />
            </>
          ) : null}

          {error ? <InlineAlert tone="error" message={error} /> : null}

          <View style={styles.submitBlock}>
            <PrimaryButton
              label={step < 2 ? 'Continue' : 'Create account'}
              onPress={handleContinue}
              loading={loading}
              loadingLabel="Creating account…"
              testID="register-continue"
            />
            {step === 2 ? (
              <Text style={styles.legal}>
                By continuing you agree to the Envelope Terms of Service and Privacy Policy.
              </Text>
            ) : null}
          </View>
        </FormBody>
      </Animated.View>
    </FormScreen>
  );
}

/** Three segments that fill as the user moves through the steps. */
function StepBar({ step }: { step: Step }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stepBar} accessible accessibilityLabel={`Step ${step + 1} of 3, ${STEPS[step].name}`}>
      <View style={styles.stepTracks}>
        {STEPS.map((s, i) => (
          <StepSegment key={s.name} filled={i <= step} />
        ))}
      </View>
      <Text style={styles.stepText}>
        Step {step + 1} of 3 · {STEPS[step].name}
      </Text>
    </View>
  );
}

function StepSegment({ filled }: { filled: boolean }) {
  const styles = useThemedStyles(createStyles);
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    fill.set(withSpring(filled ? 1 : 0, { damping: 20, stiffness: 140 }));
  }, [fill, filled]);

  const animated = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={styles.stepTrack}>
      <Animated.View style={[styles.stepFill, animated]} />
    </View>
  );
}

function StrengthBar({ filled, color }: { filled: boolean; color: string }) {
  const styles = useThemedStyles(createStyles);
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    fill.set(withSpring(filled ? 1 : 0, { damping: 18, stiffness: 180 }));
  }, [fill, filled]);

  const animated = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={styles.strengthBar}>
      <Animated.View style={[styles.strengthFill, { backgroundColor: color }, animated]} />
    </View>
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
    stepBar: {
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    stepTracks: {
      flexDirection: 'row',
      gap: 6,
    },
    stepTrack: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    stepFill: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: colors.text,
    },
    stepText: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.textMuted,
    },
    privacy: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.md,
      backgroundColor: colors.backgroundSecondary,
    },
    privacyText: {
      ...type.caption,
      color: colors.textSecondary,
      flex: 1,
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
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    strengthFill: {
      height: '100%',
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
