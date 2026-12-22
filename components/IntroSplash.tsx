import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LogoMark } from '@/components/Logo';
import { fontFamily } from '@/constants/typography';
import { useTheme } from '@/store/theme';

/** Matches `imageWidth` of the expo-splash-screen plugin in app.json. */
const START = 100;
const END = 58;
const GAP = 12;
const WORD_SIZE = 32;

const OUT_AT = 1500;
const OUT_FOR = 380;

/**
 * The first thing the app shows. It starts exactly where the native splash
 * screen leaves off (the logo, 100pt, centred on the same background), so the
 * hand-over is invisible. The logo dips and springs back, slides left as the
 * wordmark rolls out from behind it, then the whole layer fades into the app.
 */
export function IntroSplash({ onDone }: { onDone: () => void }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [wordWidth, setWordWidth] = useState(0);

  const pop = useSharedValue(0);
  const move = useSharedValue(0);
  const tag = useSharedValue(0);
  const out = useSharedValue(0);

  const group = END + GAP + wordWidth;
  const logoX = -group / 2 + END / 2;
  const wordLeft = -group / 2 + END + GAP;

  useEffect(() => {
    if (wordWidth === 0) return;

    if (reduce) {
      out.set(withDelay(500, withTiming(1, { duration: 250 })));
      const timer = setTimeout(onDone, 800);
      return () => clearTimeout(timer);
    }

    pop.set(
      withSequence(
        withTiming(1, { duration: 150, easing: Easing.in(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 220, mass: 0.7 }),
      ),
    );
    move.set(withDelay(420, withSpring(1, { damping: 17, stiffness: 120 })));
    tag.set(withDelay(820, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
    out.set(withDelay(OUT_AT, withTiming(1, { duration: OUT_FOR, easing: Easing.in(Easing.quad) })));

    const timer = setTimeout(onDone, OUT_AT + OUT_FOR + 20);
    return () => clearTimeout(timer);
  }, [move, onDone, out, pop, reduce, tag, wordWidth]);

  const layerStyle = useAnimatedStyle(() => ({ opacity: 1 - out.value }));

  const groupStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + out.value * 0.06 }],
  }));

  const logoStyle = useAnimatedStyle(() => {
    const shrink = interpolate(move.value, [0, 1], [1, END / START]);
    return {
      transform: [
        { translateX: logoX * move.value },
        { scale: shrink * (1 - pop.value * 0.12) },
        { rotate: `${pop.value * -6}deg` },
      ],
    };
  });

  const wordStyle = useAnimatedStyle(() => ({
    opacity: interpolate(move.value, [0.25, 0.85], [0, 1], 'clamp'),
    transform: [{ translateX: interpolate(move.value, [0, 1], [-wordWidth * 0.6, 0]) }],
  }));

  const tagStyle = useAnimatedStyle(() => ({
    opacity: tag.value,
    transform: [{ translateY: (1 - tag.value) * 8 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.layer, { backgroundColor: colors.background }, layerStyle]}
      onLayout={() => {
        // The layer now covers the screen exactly as the native splash did,
        // so the native one can go without a visible change.
        SplashScreen.hide();
      }}
    >
      <Animated.View style={[styles.anchor, groupStyle]}>
        {/* The wordmark sits under the logo so it appears to slide out of it. */}
        <Animated.View
          style={[styles.word, { left: wordLeft, top: -WORD_SIZE * 0.66 }, wordStyle]}
          onLayout={(e) => setWordWidth(e.nativeEvent.layout.width)}
        >
          <Text style={[styles.wordText, { color: colors.text }]}>Envelope</Text>
        </Animated.View>

        <Animated.View style={[styles.logo, logoStyle]}>
          <LogoMark size={START} />
        </Animated.View>

        <Animated.View style={[styles.tag, tagStyle]}>
          <Text style={[styles.tagText, { color: colors.textSecondary }]}>
            Send money with a link
          </Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  anchor: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 0,
    height: 0,
  },
  logo: {
    position: 'absolute',
    left: -START / 2,
    top: -START / 2,
    width: START,
    height: START,
  },
  word: {
    position: 'absolute',
  },
  wordText: {
    fontFamily: fontFamily.bold,
    fontSize: WORD_SIZE,
    lineHeight: WORD_SIZE * 1.3,
    letterSpacing: -0.6,
  },
  tag: {
    position: 'absolute',
    top: END / 2 + 16,
    left: -140,
    width: 280,
    alignItems: 'center',
  },
  tagText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
  },
});
