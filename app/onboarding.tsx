import React, { useCallback, useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { LogoMark } from '@/components/Logo';
import { PagerDots } from '@/components/motion';
import { OnboardingScene } from '@/components/OnboardingScene';
import { PrimaryButton } from '@/components/PrimaryButton';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { layout, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

const SLIDES = [
  {
    title: 'Send money with just a link',
    body: 'No need to ask for their number. Pick an amount and share the link.',
  },
  {
    title: 'Share it anywhere',
    body: 'WhatsApp, SMS or any chat. Links nobody claims expire on their own.',
  },
  {
    title: 'Paid only when claimed',
    body: 'The money stays in your wallet until they open the link and claim it.',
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
    <View style={styles.screen}>
      <View style={[styles.panel, { paddingTop: insets.top + spacing.md }]} {...swipe.panHandlers}>
        <View style={styles.topRow}>
          <LogoMark size={30} />
          <Pressable
            onPress={finish}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip introduction"
            style={({ pressed }) => [isLast && styles.hidden, pressed && styles.pressed]}
            disabled={isLast}
          >
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        </View>
        <View style={styles.stage}>
          <OnboardingScene key={index} index={index} envelopeSize={envelopeSize} />
        </View>
      </View>

      <View style={[styles.lower, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Animated.View
          key={`copy-${index}`}
          entering={enter.springify().damping(20).stiffness(160)}
          style={styles.copy}
        >
          <Text style={styles.title} accessibilityRole="header">
            {slide.title}
          </Text>
          <Text style={styles.body}>{slide.body}</Text>
        </Animated.View>

        <View accessible accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
          <PagerDots
            count={SLIDES.length}
            index={index}
            activeColor={colors.primary}
            inactiveColor={colors.borderStrong}
          />
        </View>

        <View style={styles.actions}>
          <PrimaryButton label={isLast ? 'Get started' : 'Continue'} onPress={next} />
          <PrimaryButton
            label="Back"
            variant="ghost"
            size="md"
            onPress={back}
            disabled={index === 0}
            style={index === 0 && styles.hidden}
          />
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    panel: {
      flex: 1,
      minHeight: 280,
      paddingHorizontal: layout.screenPadding,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      backgroundColor: colors.primaryMuted,
      overflow: 'hidden',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    hidden: {
      opacity: 0,
    },
    pressed: {
      opacity: 0.6,
    },
    skip: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.accent,
    },
    stage: {
      flex: 1,
      width: '100%',
      maxWidth: 420,
      maxHeight: 400,
      marginVertical: 'auto',
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
    },
    lower: {
      width: '100%',
      maxWidth: 440,
      alignSelf: 'center',
      paddingHorizontal: layout.screenPadding,
      paddingTop: spacing.xxl,
      gap: spacing.xl,
    },
    copy: {
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: {
      ...type.title,
      color: colors.text,
      textAlign: 'center',
    },
    body: {
      ...type.body,
      color: colors.textSecondary,
      textAlign: 'center',
      maxWidth: 300,
    },
    actions: {
      gap: spacing.xs,
    },
  });
