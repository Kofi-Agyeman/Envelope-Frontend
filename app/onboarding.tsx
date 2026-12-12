import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { DigitalEnvelope } from '@/components/DigitalEnvelope';
import type { EnvelopeVisualState } from '@/components/DigitalEnvelope';
import { Icon, type IconName } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { PrimaryButton } from '@/components/PrimaryButton';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { layout, radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

type Slide = {
  step: string;
  title: string;
  body: string;
  state: EnvelopeVisualState;
  sealed: boolean;
  points: { icon: IconName; text: string }[];
};

const SLIDES: Slide[] = [
  {
    step: 'Welcome',
    title: 'Send money without asking for their number',
    body: 'No awkward requests. You decide how much, and we handle the rest.',
    state: 'idle',
    sealed: false,
    points: [
      { icon: 'wallet', text: 'Works with your mobile money wallet' },
      { icon: 'lock', text: 'Your recipient’s number stays private' },
    ],
  },
  {
    step: 'Create',
    title: 'Choose an amount and get a private link',
    body: 'Each envelope is sealed with exactly the amount you picked.',
    state: 'waiting',
    sealed: true,
    points: [
      { icon: 'link', text: 'Share the link on WhatsApp, SMS or anywhere' },
      { icon: 'clock', text: 'Unclaimed envelopes expire on their own' },
    ],
  },
  {
    step: 'Claim',
    title: 'Money moves only when it is claimed',
    body: 'The recipient opens the link and enters their number. Only then is the payment sent.',
    state: 'completed',
    sealed: true,
    points: [
      { icon: 'shield', text: 'Funds stay in your wallet until then' },
      { icon: 'bell', text: 'You are notified the moment it lands' },
    ],
  },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { completeOnboarding } = useAuth();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;
  const envelopeSize = Math.min(188, width * 0.46, height * 0.2);

  const finish = useCallback(() => {
    completeOnboarding();
    haptics.success();
    router.replace('/(tabs)');
  }, [completeOnboarding, router]);

  const next = useCallback(() => {
    haptics.light();
    if (isLast) {
      finish();
      return;
    }
    setIndex((i) => i + 1);
  }, [finish, isLast]);

  const back = useCallback(() => {
    haptics.light();
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.topRow}>
        <LogoMark size={30} />
        <View style={styles.progress} accessible accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressTrack,
                i === index && styles.progressCurrent,
                i < index && styles.progressDone,
              ]}
            />
          ))}
        </View>
        <Pressable
          onPress={finish}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Skip introduction"
          style={({ pressed }) => [styles.skipWrap, isLast && styles.hidden, pressed && { opacity: 0.6 }]}
          disabled={isLast}
        >
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.stage}>
        <View style={styles.stagePanel}>
          <DigitalEnvelope
            key={index}
            size={envelopeSize}
            state={slide.state}
            sealed={slide.sealed}
          />
        </View>
      </View>

      <Animated.View key={`copy-${index}`} entering={FadeInDown.duration(320)} style={styles.copy}>
        <Text style={styles.step}>
          {index + 1} of {SLIDES.length} · {slide.step}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          {slide.title}
        </Text>
        <Text style={styles.body}>{slide.body}</Text>

        <View style={styles.points}>
          {slide.points.map((point) => (
            <Animated.View key={point.text} entering={FadeIn.delay(120).duration(300)} style={styles.point}>
              <View style={styles.pointIcon}>
                <Icon name={point.icon} size={16} color={colors.text} />
              </View>
              <Text style={styles.pointText}>{point.text}</Text>
            </Animated.View>
          ))}
        </View>
      </Animated.View>

      <View style={styles.actions}>
        {index > 0 ? (
          <PrimaryButton label="Back" variant="secondary" onPress={back} style={styles.backButton} />
        ) : null}
        <PrimaryButton
          label={isLast ? 'Get started' : 'Continue'}
          onPress={next}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: layout.screenPadding,
      maxWidth: 480,
      width: '100%',
      alignSelf: 'center',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
    },
    progress: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    progressTrack: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.borderStrong,
    },
    progressCurrent: {
      width: 24,
      backgroundColor: colors.text,
    },
    progressDone: {
      backgroundColor: colors.textMuted,
    },
    skipWrap: {
      width: 30,
      alignItems: 'flex-end',
    },
    hidden: {
      opacity: 0,
    },
    skip: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    stage: {
      flex: 1,
      justifyContent: 'center',
      minHeight: 220,
      paddingVertical: spacing.xl,
    },
    stagePanel: {
      flex: 1,
      maxHeight: 340,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.xxl + 4,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    copy: {
      gap: spacing.sm,
      marginBottom: spacing.xxl,
    },
    step: {
      ...type.overline,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    title: {
      ...type.title,
      color: colors.text,
    },
    body: {
      ...type.body,
      color: colors.textSecondary,
    },
    points: {
      marginTop: spacing.md,
      gap: spacing.sm + 2,
    },
    point: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    pointIcon: {
      width: 32,
      height: 32,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundSecondary,
    },
    pointText: {
      ...type.callout,
      color: colors.text,
      flexShrink: 1,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    backButton: {
      flex: 1,
    },
    nextButton: {
      flex: 2,
    },
  });
