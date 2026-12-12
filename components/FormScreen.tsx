import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { KeyboardSafeScrollView } from '@/components/KeyboardSafeScrollView';
import { formContent } from '@/components/ui';
import { spacing } from '@/constants/layout';
import { type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';

/**
 * Shared frame for single-purpose form screens (sign in, sign up, password
 * reset): a narrow centred column that stays above the keyboard, with an
 * optional footer pinned to the bottom when the content is short.
 */
export function FormScreen({
  top,
  children,
  footer,
}: {
  top?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <KeyboardSafeScrollView
      style={styles.screen}
      contentContainerStyle={[
        formContent,
        styles.content,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {top}
      {children}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </KeyboardSafeScrollView>
  );
}

/** Title block at the top of a form, with an optional icon above it. */
export function FormHeader({
  title,
  subtitle,
  icon,
  iconTone = 'neutral',
  align = 'left',
  style,
}: {
  title: string;
  subtitle?: React.ReactNode;
  icon?: IconName;
  iconTone?: 'neutral' | 'success' | 'brand';
  align?: 'left' | 'center';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const centered = align === 'center';
  const tone =
    iconTone === 'success'
      ? { fg: colors.success, bg: colors.successMuted }
      : iconTone === 'brand'
        ? { fg: colors.onPrimary, bg: colors.primary }
        : { fg: colors.text, bg: colors.backgroundSecondary };
  return (
    <Animated.View
      entering={FadeIn.duration(320)}
      style={[styles.header, centered && styles.headerCentered, style]}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: tone.bg }]}>
          <Icon name={icon} size={26} color={tone.fg} strokeWidth={2} />
        </View>
      ) : null}
      <Text style={[styles.title, centered && styles.textCentered]} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, centered && styles.textCentered]}>{subtitle}</Text>
      ) : null}
    </Animated.View>
  );
}

/** Vertical stack for the fields of a form, animated in after the header. */
export function FormBody({ children }: { children: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Animated.View entering={FadeInDown.delay(60).duration(380)} style={styles.body}>
      {children}
    </Animated.View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flexGrow: 1,
    },
    footer: {
      marginTop: 'auto',
      paddingTop: spacing.huge,
    },
    header: {
      marginTop: spacing.xxl,
      gap: spacing.sm,
    },
    headerCentered: {
      alignItems: 'center',
    },
    icon: {
      width: 56,
      height: 56,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md,
    },
    title: {
      ...type.title,
      color: colors.text,
    },
    subtitle: {
      ...type.body,
      color: colors.textSecondary,
    },
    textCentered: {
      textAlign: 'center',
    },
    body: {
      marginTop: spacing.xxxl,
      gap: spacing.xl,
    },
  });
