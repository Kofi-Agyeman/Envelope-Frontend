import React, { useCallback, useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { PagerDots } from '@/components/motion';
import { OnboardingScene } from '@/components/OnboardingScene';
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
  points: { icon: IconName; text: string }[];
};

const SLIDES: Slide[] = [
  {
    step: 'Welcome',
    title: 'Send money without asking for their number',
    body: 'No awkward requests. You decide how much, and we handle the rest.',
    points: [
      { icon: 'wallet', text: 'Works with your mobile money wallet' },
      { icon: 'lock', text: 'Your recipient’s number stays private' },
    ],
  },
  {
    step: 'Create',
    title: 'Choose an amount and get a private link',
    body: 'Each envelope is sealed with exactly the amount you picked.',
    points: [
      { icon: 'link', text: 'Share the link on WhatsApp, SMS or anywhere' },
      { icon: 'clock', text: 'Unclaimed envelopes expire on their own' },
    ],
  },
  {
    step: 'Claim',
    title: 'Money moves only when it is claimed',
    body: 'The recipient opens the link and enters their number. Only then is the payment sent.',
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
  // Which way the last page change went, so new copy slides in from that side.
  const [direction, setDirection] = useState<1 | -1>(1);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;
  const envelopeSize = Math.min(150, width * 0.38, height * 0.17);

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
    setDirection(1);
    setIndex((i) => i + 1);
  }, [finish, isLast]);

  const back = useCallback(() => {
    haptics.light();
    setDirection(-1);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Swiping the illustration pages through the intro. Swiping past the last
  // page does nothing: finishing stays an explicit tap on "Get started".
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -40 && index < SLIDES.length - 1) {
            haptics.light();
            setDirection(1);
            setIndex(index + 1);
          } else if (g.dx > 40 && index > 0) {
            haptics.light();
            setDirection(-1);
            setIndex(index - 1);
          }
        },
      }),
    [index],
  );

  const enter = direction === 1 ? FadeInRight : FadeInLeft;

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
          <PagerDots
            count={SLIDES.length}
            index={index}
            activeColor={colors.text}
            inactiveColor={colors.borderStrong}
            doneColor={colors.textMuted}
          />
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

      <View style={styles.stage} {...swipe.panHandlers}>
        <View style={styles.stagePanel}>
          <OnboardingScene key={index} index={index} envelopeSize={envelopeSize} />
        </View>
      </View>

      <Animated.View
        key={`copy-${index}`}
        entering={enter.springify().damping(20).stiffness(160)}
        style={styles.copy}
      >
        <Text style={styles.step}>
          {index + 1} of {SLIDES.length} · {slide.step}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          {slide.title}
        </Text>
        <Text style={styles.body}>{slide.body}</Text>

        <View style={styles.points}>
          {slide.points.map((point, i) => (
            <Animated.View
              key={point.text}
              entering={enter.delay(120 + i * 70).springify().damping(20).stiffness(160)}
              style={styles.point}
            >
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
