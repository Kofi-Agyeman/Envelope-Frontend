import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Shared motion for the app. Everything here respects the system "reduce
 * motion" setting: endless loops stop, and one-off effects jump to their end
 * state, so the UI stays usable for people who turn animation off.
 */

/** Entrance for the nth item of a list: a short rise with a spring. */
export function enterUp(index: number, baseDelay = 0) {
  return FadeInDown.delay(baseDelay + Math.min(index, 8) * 55)
    .springify()
    .damping(19)
    .stiffness(170);
}

type FloatProps = {
  children: React.ReactNode;
  /** Peak vertical travel, in points. */
  amplitude?: number;
  /** One full up-and-down cycle, in ms. */
  duration?: number;
  delay?: number;
  /** Peak rotation either side, in degrees. */
  rotate?: number;
  style?: StyleProp<ViewStyle>;
};

/** A slow, endless drift, for illustrations that should feel alive. */
export function Float({
  children,
  amplitude = 6,
  duration = 3200,
  delay = 0,
  rotate = 0,
  style,
}: FloatProps) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0.5);

  useEffect(() => {
    if (reduce) return;
    t.set(
      withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: duration / 2, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: duration / 2, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        ),
      ),
    );
    return () => cancelAnimation(t);
  }, [delay, duration, reduce, t]);

  const animated = useAnimatedStyle(() => ({
    transform: [
      { translateY: (t.value - 0.5) * 2 * amplitude },
      { rotate: `${(t.value - 0.5) * 2 * rotate}deg` },
    ],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

type PopInProps = {
  children: React.ReactNode;
  delay?: number;
  /** Starting scale. */
  from?: number;
  style?: StyleProp<ViewStyle>;
};

/** Springs in from a smaller size, slightly overshooting, after `delay`. */
export function PopIn({ children, delay = 0, from = 0.3, style }: PopInProps) {
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    p.set(withDelay(delay, withSpring(1, { damping: 11, stiffness: 170, mass: 0.8 })));
    return () => cancelAnimation(p);
  }, [delay, p, reduce]);

  const animated = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 1.6),
    transform: [{ scale: from + (1 - from) * p.value }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/**
 * Animates a number towards `target` whenever it changes, starting from the
 * value currently on screen (from 0 the first time). Returns the value to
 * render this frame.
 */
export function useCountUp(target: number, duration = 900): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    const from = shown.current;
    const span = reduce ? 0 : duration;
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const progress = span === 0 ? 1 : Math.min(1, (Date.now() - start) / span);
      // Ease out cubic: fast at first, settling gently on the final figure.
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      shown.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, reduce, target]);

  return value;
}

type DotsProps = {
  count: number;
  index: number;
  activeColor: string;
  inactiveColor: string;
  doneColor?: string;
};

/** Page dots where the current one stretches into a pill. */
export function PagerDots({ count, index, activeColor, inactiveColor, doneColor }: DotsProps) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, i) => (
        <Dot
          key={i}
          active={i === index}
          color={i === index ? activeColor : i < index && doneColor ? doneColor : inactiveColor}
        />
      ))}
    </View>
  );
}

function Dot({ active, color }: { active: boolean; color: string }) {
  const w = useSharedValue(active ? 24 : 8);

  useEffect(() => {
    w.set(withSpring(active ? 24 : 8, { damping: 16, stiffness: 220 }));
  }, [active, w]);

  const animated = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, animated]} />;
}

type RingProps = {
  size: number;
  color: string;
  /** Rings repeat while true; a single ring plays once when false. */
  loop?: boolean;
  delay?: number;
};

/** A soft ring that grows and fades, behind something that is working or done. */
export function PulseRing({ size, color, loop = true, delay = 0 }: RingProps) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    const once = withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) });
    p.set(withDelay(delay, loop ? withRepeat(once, -1, false) : once));
    return () => cancelAnimation(p);
  }, [delay, loop, p, reduce]);

  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.15, 1], [0, 0.35, 0]),
    transform: [{ scale: interpolate(p.value, [0, 1], [0.7, 1.35]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { width: size, height: size, borderRadius: size / 2, borderColor: color },
        animated,
      ]}
    />
  );
}

type BurstProps = {
  colors: string[];
  /** How far the pieces travel from the centre, in points. */
  radius?: number;
  count?: number;
};

/**
 * A one-off burst of small pieces from the centre of its parent, for the
 * moment money is sent. Kept small and quick so it reads as confirmation, not
 * a celebration screen.
 */
export function SuccessBurst({ colors, radius = 120, count = 14 }: BurstProps) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    p.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(p);
  }, [p, reduce]);

  if (reduce) return null;

  return (
    <View pointerEvents="none" style={styles.burst}>
      {Array.from({ length: count }, (_, i) => {
        // Even spread with a deterministic wobble, so it looks scattered
        // without depending on random numbers during render.
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
        const distance = radius * (0.72 + ((i * 37) % 10) / 34);
        return (
          <BurstPiece
            key={i}
            progress={p}
            dx={Math.cos(angle) * distance}
            dy={Math.sin(angle) * distance}
            color={colors[i % colors.length]}
            round={i % 3 !== 0}
            spin={(i % 2 ? 1 : -1) * (120 + i * 12)}
          />
        );
      })}
    </View>
  );
}

function BurstPiece({
  progress,
  dx,
  dy,
  color,
  round,
  spin,
}: {
  progress: SharedValue<number>;
  dx: number;
  dy: number;
  color: string;
  round: boolean;
  spin: number;
}) {
  const animated = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: interpolate(t, [0, 0.1, 0.7, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: dx * t },
        // A touch of gravity: pieces rise, then drift down at the end.
        { translateY: dy * t + 26 * t * t },
        { rotate: `${spin * t}deg` },
        { scale: interpolate(t, [0, 0.2, 1], [0.4, 1, 0.7]) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        round
          ? { width: 8, height: 8, borderRadius: 4, backgroundColor: color }
          : { width: 10, height: 5, borderRadius: 1.5, backgroundColor: color },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  burst: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  piece: {
    position: 'absolute',
  },
});
