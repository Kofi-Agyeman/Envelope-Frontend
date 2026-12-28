import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loadingLabel?: string;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
};

/**
 * The one button used for every call to action. Solid fills, sentence-case
 * labels and a small press scale; no gradients, so it reads as a control
 * rather than a decoration.
 */
export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'lg',
  loadingLabel,
  icon,
  style,
  accessibilityHint,
  testID,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const pressed = useSharedValue(0);
  const inactive = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.015 }],
  }));

  const handlePress = () => {
    if (inactive) return;
    haptics.medium();
    onPress();
  };

  const spinnerColor =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'danger'
        ? colors.error
        : colors.text;

  return (
    <Animated.View style={[styles.wrap, animatedStyle, style]}>
      <Pressable
        testID={testID}
        onPress={handlePress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: inactive, busy: loading }}
        onPressIn={() => {
          pressed.value = withSpring(1, { damping: 16, stiffness: 320 });
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, { damping: 16, stiffness: 320 });
        }}
        style={({ pressed: isPressed }) => [
          styles.base,
          size === 'md' && styles.baseMd,
          size === 'sm' && styles.baseSm,
          styles[variant],
          isPressed && variant === 'primary' && styles.primaryPressed,
          isPressed && variant !== 'primary' && styles.neutralPressed,
          disabled && !loading && variant === 'primary' && styles.primaryDisabled,
          disabled && !loading && variant !== 'primary' && styles.neutralDisabled,
        ]}
      >
        <View style={styles.content}>
          {loading ? <ActivityIndicator color={spinnerColor} size="small" /> : icon}
          <Text
            style={[
              styles.label,
              size === 'md' && styles.labelMd,
              size === 'sm' && styles.labelSm,
              variant === 'primary' && styles.labelPrimary,
              variant === 'secondary' && styles.labelSecondary,
              variant === 'ghost' && styles.labelGhost,
              variant === 'danger' && styles.labelDanger,
              disabled && !loading && variant === 'primary' && styles.labelDisabled,
            ]}
            numberOfLines={1}
          >
            {loading && loadingLabel ? loadingLabel : label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    wrap: {
      alignSelf: 'stretch',
    },
    base: {
      height: 50,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
    },
    baseMd: {
      height: 44,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.lg,
    },
    baseSm: {
      height: 36,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.md + 2,
    },
    primary: {
      backgroundColor: colors.primary,
    },
    primaryPressed: {
      backgroundColor: colors.primaryDark,
    },
    primaryDisabled: {
      backgroundColor: colors.backgroundSecondary,
    },
    secondary: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    ghost: {
      backgroundColor: 'transparent',
    },
    danger: {
      backgroundColor: colors.errorMuted,
    },
    neutralPressed: {
      backgroundColor: colors.backgroundSecondary,
    },
    neutralDisabled: {
      opacity: 0.45,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    label: {
      ...type.button,
      color: colors.onPrimary,
    },
    labelMd: {
      fontSize: 14,
    },
    labelSm: {
      fontSize: 13,
      lineHeight: 18,
    },
    labelPrimary: {
      color: colors.onPrimary,
    },
    labelSecondary: {
      color: colors.text,
    },
    labelGhost: {
      color: colors.textSecondary,
      fontFamily: fontFamily.semibold,
    },
    labelDanger: {
      color: colors.error,
    },
    labelDisabled: {
      color: colors.textMuted,
    },
  });

export default PrimaryButton;
