import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { FormHeader, FormScreen } from '@/components/FormScreen';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';

const STEPS = [
  'Open the email from Envelope',
  'Tap the reset link inside',
  'Choose a new password, then sign in',
];

export default function ResetSentScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  const handleDone = useCallback(() => {
    haptics.light();
    router.replace('/(auth)/login');
  }, [router]);

  return (
    <FormScreen
      footer={
        <View style={styles.actions}>
          <PrimaryButton
            label="Back to sign in"
            onPress={handleDone}
            accessibilityHint="Returns to the sign-in screen"
          />
          <PrimaryButton
            label="Use a different email"
            variant="ghost"
            size="md"
            onPress={() => router.replace('/(auth)/forgot-password')}
          />
        </View>
      }
    >
      <FormHeader
        icon="mail"
        iconTone="success"
        align="center"
        title="Check your email"
        style={styles.header}
        subtitle={
          <>
            We sent a password reset link to{' '}
            {email ? <Text style={styles.email}>{email}</Text> : 'the email on your account'}.
          </>
        }
      />

      <Animated.View entering={FadeInDown.delay(80).duration(380)} style={styles.steps}>
        {STEPS.map((step, index) => (
          <View key={step} style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
        <View style={styles.tip}>
          <Icon name="info" size={14} color={colors.textMuted} />
          <Text style={styles.tipText}>Can&apos;t find it? Check your spam or promotions folder.</Text>
        </View>
      </Animated.View>
    </FormScreen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      marginTop: spacing.huge + spacing.xl,
    },
    email: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    steps: {
      marginTop: spacing.xxxl,
      padding: spacing.lg,
      gap: spacing.md,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    stepNumber: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundSecondary,
    },
    stepNumberText: {
      ...type.meta,
      fontFamily: fontFamily.bold,
      color: colors.text,
    },
    stepText: {
      ...type.callout,
      color: colors.text,
      flex: 1,
    },
    tip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.xs,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    tipText: {
      ...type.meta,
      color: colors.textMuted,
      flex: 1,
    },
    actions: {
      gap: spacing.xs,
    },
  });
