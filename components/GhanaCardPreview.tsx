import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import type { Palette } from '@/constants/theme';
import { fontFamily, tabularNums } from '@/constants/typography';
import { useThemedStyles, useTheme } from '@/store/theme';

/** The ten digits of a Ghana Card PIN, as typed (no prefix, no hyphens). */
export function ghanaCardDigits(value: string): string {
  return value.replace(/^\s*GHA-?/i, '').replace(/\D/g, '').slice(0, 10);
}

/** Formats typed digits as the part after "GHA-": 123456789-0. */
export function formatGhanaCardInput(value: string): string {
  const d = ghanaCardDigits(value);
  return d.length > 9 ? `${d.slice(0, 9)}-${d.slice(9)}` : d;
}

/** The full PIN the backend expects, e.g. GHA-123456789-0. */
export function ghanaCardPin(value: string): string {
  return `GHA-${formatGhanaCardInput(value)}`;
}

export function isValidGhanaCard(value: string): boolean {
  return /^GHA-\d{9}-\d$/.test(ghanaCardPin(value));
}

const GHANA = { red: '#CE1126', gold: '#FCD116', green: '#006B3F' };
const PLACEHOLDER = 'GHA-000000000-0';

type Props = {
  /** Holder's name, from the first sign-up step. */
  name: string;
  /** What the user has typed so far (digits, with or without the prefix). */
  value: string;
};

/**
 * A stylised Ghana Card that fills in as the user types, so it is obvious
 * which number we are asking for. It tilts in when shown, sways gently while
 * idle, and gets a light sweep and a check once the number is complete.
 * It is a drawing of where the number sits, not a replica of the card.
 */
export function GhanaCardPreview({ name, value }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);

  const digits = ghanaCardDigits(value);
  const valid = isValidGhanaCard(value);
  const pin = ghanaCardPin(value);
  // Typed characters in full colour, the rest as a faint template.
  const typedLength = digits.length === 0 ? 0 : 4 + digits.length + (digits.length > 9 ? 1 : 0);

  const enter = useSharedValue(reduce ? 1 : 0);
  const sway = useSharedValue(0.5);
  const bump = useSharedValue(0);
  const shine = useSharedValue(0);
  const check = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    enter.set(withSpring(1, { damping: 14, stiffness: 110 }));
    sway.set(
      withDelay(
        900,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        ),
      ),
    );
    return () => {
      cancelAnimation(enter);
      cancelAnimation(sway);
    };
  }, [enter, reduce, sway]);

  // A small nudge on the number for every keystroke.
  useEffect(() => {
    if (reduce || digits.length === 0) return;
    bump.set(withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 10, stiffness: 300 })));
  }, [bump, digits.length, reduce]);

  useEffect(() => {
    if (valid) {
      check.set(withSpring(1, { damping: 10, stiffness: 200 }));
      if (!reduce) {
        shine.set(0);
        shine.set(withTiming(1, { duration: 850, easing: Easing.inOut(Easing.cubic) }));
      }
    } else {
      check.set(withTiming(0, { duration: 140 }));
    }
  }, [check, reduce, shine, valid]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(enter.value, [0, 0.4], [0, 1], 'clamp'),
    transform: [
      { perspective: 900 },
      { translateY: (1 - enter.value) * 24 },
      { rotateX: `${(1 - enter.value) * 18 + (sway.value - 0.5) * 3}deg` },
      { rotateY: `${(1 - enter.value) * -28 + (sway.value - 0.5) * 6}deg` },
    ],
  }));

  const pinStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + bump.value * 0.035 }],
  }));

  const shineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shine.value, [0, 0.1, 0.9, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: interpolate(shine.value, [0, 1], [-width * 0.6, width * 1.2]) },
      { rotate: '18deg' },
    ],
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: check.value,
    transform: [{ scale: 0.4 + check.value * 0.6 }],
  }));

  return (
    <Animated.View
      style={[styles.card, cardStyle]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Ghana Card preview. Personal ID number ${digits.length ? pin : 'not entered yet'}`}
    >
      <View style={styles.flag}>
        <View style={[styles.flagBand, { backgroundColor: GHANA.red }]} />
        <View style={[styles.flagBand, { backgroundColor: GHANA.gold }]} />
        <View style={[styles.flagBand, { backgroundColor: GHANA.green }]} />
      </View>

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path
              d="M12 2.5l2.83 6.24 6.82.73-5.1 4.6 1.43 6.71L12 17.36 6.02 20.78l1.43-6.71-5.1-4.6 6.82-.73z"
              fill={colors.text}
            />
          </Svg>
          <Text style={styles.headerTitle}>GHANA CARD</Text>
        </View>
        <Animated.View style={[styles.check, checkStyle]}>
          <Icon name="check" size={12} color="#FFFFFF" strokeWidth={3} />
        </Animated.View>
      </View>

      <View style={styles.body}>
        <View style={styles.photo}>
          <Svg width="70%" height="78%" viewBox="0 0 40 48">
            <Circle cx="20" cy="16" r="9" fill={colors.textMuted} opacity={0.45} />
            <Path d="M3 48c1.5-11 8.5-17 17-17s15.5 6 17 17z" fill={colors.textMuted} opacity={0.45} />
          </Svg>
        </View>

        <View style={styles.fields}>
          <Text style={styles.fieldLabel}>Name</Text>
          <Text style={styles.fieldValue} numberOfLines={1}>
            {name.trim() ? name.trim().toUpperCase() : 'YOUR FULL NAME'}
          </Text>

          <Text style={[styles.fieldLabel, styles.pinLabel]}>Personal ID Number</Text>
          <Animated.View style={[styles.pinBox, valid && styles.pinBoxValid, pinStyle]}>
            <Text style={styles.pin} numberOfLines={1}>
              <Text style={styles.pinTyped}>{pin.slice(0, typedLength)}</Text>
              <Text style={styles.pinTemplate}>{PLACEHOLDER.slice(typedLength)}</Text>
            </Text>
          </Animated.View>
        </View>
      </View>

      <View style={styles.footerRow}>
        <Svg width={34} height={24} viewBox="0 0 34 24">
          <Rect x="0.5" y="0.5" width="33" height="23" rx="5" fill={GHANA.gold} opacity={0.85} />
          <Path d="M11 1v22M23 1v22M1 8h10M23 8h10M1 16h10M23 16h10" stroke="#8A6B00" strokeWidth={1} opacity={0.6} />
        </Svg>
        <Text style={styles.footerText}>Republic of Ghana</Text>
      </View>

      {width > 0 ? <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]} /> : null}
    </Animated.View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      width: '100%',
      aspectRatio: 1.586,
      maxHeight: 230,
      alignSelf: 'center',
      borderRadius: 18,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 12,
      backgroundColor: colors.surfaceElevated,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
      overflow: 'hidden',
      justifyContent: 'space-between',
    },
    flag: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 5,
      flexDirection: 'row',
    },
    flagBand: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    headerTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1.6,
      color: colors.text,
    },
    check: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.success,
    },
    body: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    photo: {
      width: '24%',
      aspectRatio: 0.8,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'flex-end',
      overflow: 'hidden',
      backgroundColor: colors.backgroundSecondary,
    },
    fields: {
      flex: 1,
      gap: 2,
    },
    fieldLabel: {
      fontFamily: fontFamily.medium,
      fontSize: 10,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    fieldValue: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: colors.text,
    },
    pinLabel: {
      marginTop: 8,
    },
    pinBox: {
      alignSelf: 'flex-start',
      marginLeft: -6,
      marginTop: 2,
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 7,
      backgroundColor: colors.primaryMuted,
    },
    pinBoxValid: {
      backgroundColor: colors.successMuted,
    },
    pin: {
      fontFamily: fontFamily.bold,
      fontSize: 15.5,
      letterSpacing: 0.6,
      ...tabularNums,
    },
    pinTyped: {
      color: colors.text,
    },
    pinTemplate: {
      color: colors.textMuted,
      opacity: 0.55,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    footerText: {
      fontFamily: fontFamily.medium,
      fontSize: 10.5,
      letterSpacing: 0.3,
      color: colors.textMuted,
    },
    shine: {
      position: 'absolute',
      top: -60,
      bottom: -60,
      left: 0,
      width: 54,
      backgroundColor: 'rgba(255, 255, 255, 0.32)',
    },
  });
