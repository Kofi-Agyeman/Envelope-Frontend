import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import { enterUp } from '@/components/motion';
import { layout, radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { haptics } from '@/utils/haptics';

/**
 * Layout primitives shared by every screen. Keeping cards, headers, lists and
 * feedback in one place is what makes the screens read as one product.
 */

/* -------------------------------------------------------------------------- */
/* Surfaces                                                                   */
/* -------------------------------------------------------------------------- */

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { shadows } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.card, shadows.card, padded && styles.cardPadded, style]}>
      {children}
    </View>
  );
}

export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.divider, { marginLeft: inset }, style]} />;
}

/* -------------------------------------------------------------------------- */
/* Headers                                                                    */
/* -------------------------------------------------------------------------- */

/** Large title at the top of a tab. */
export function ScreenHeader({
  title,
  subtitle,
  trailing,
}: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.screenHeader}>
      <View style={styles.flex}>
        <Text style={styles.screenTitle} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.screenSubtitle}>{subtitle}</Text> : null}
      </View>
      {trailing ? <View style={styles.screenHeaderTrailing}>{trailing}</View> : null}
    </View>
  );
}

/**
 * Compact navigation bar for pushed screens: back button, centred title and an
 * optional trailing action. The two side slots are the same width so the title
 * stays optically centred.
 */
export function TopBar({
  title,
  onBack,
  trailing,
  backIcon = 'chevronBack',
  backLabel = 'Go back',
  style,
}: {
  title?: string;
  onBack?: () => void;
  trailing?: React.ReactNode;
  backIcon?: IconName;
  backLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.topBar, style]}>
      <View style={styles.topBarSide}>
        {onBack ? (
          <IconButton icon={backIcon} onPress={onBack} accessibilityLabel={backLabel} />
        ) : null}
      </View>
      {title ? (
        <Text style={styles.topBarTitle} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      ) : (
        <View style={styles.flex} />
      )}
      <View style={[styles.topBarSide, styles.topBarSideEnd]}>{trailing}</View>
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            haptics.light();
            onAction();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [styles.sectionAction, pressed && styles.pressedFade]}
        >
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
          <Icon name="chevronForward" size={13} color={colors.accent} strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Small label above a grouped list, as in iOS settings. */
export function GroupLabel({
  children,
  style,
}: {
  children: string;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={style}>
      <Text style={styles.groupLabel} accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

/** Explanatory text under a grouped list. */
export function GroupFooter({ children }: { children: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.groupFooter}>{children}</Text>;
}

/* -------------------------------------------------------------------------- */
/* Controls                                                                   */
/* -------------------------------------------------------------------------- */

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size = 40,
  iconSize,
  disabled,
  dot,
}: {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'surface' | 'plain' | 'primary' | 'ink';
  size?: number;
  iconSize?: number;
  disabled?: boolean;
  /** Shows a small attention dot in the corner. */
  dot?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const color =
    variant === 'primary' ? colors.onPrimary : variant === 'ink' ? colors.onInk : colors.text;
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        haptics.light();
        onPress();
      }}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'surface' && styles.iconButtonSurface,
        variant === 'primary' && { backgroundColor: colors.primary },
        variant === 'ink' && styles.iconButtonInk,
        pressed && (variant === 'primary' ? { backgroundColor: colors.primaryDark } : styles.iconButtonPressed),
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={iconSize ?? Math.round(size * 0.47)} color={color} strokeWidth={2} />
      {dot ? <View style={styles.iconButtonDot} /> : null}
    </Pressable>
  );
}

/** react-native-web tints the knob green unless told otherwise. */
const webThumb = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : null;

/** The one on/off switch of the app, in the brand colour. */
export function Toggle({
  value,
  onValueChange,
  disabled,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.borderStrong, true: colors.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.borderStrong}
      accessibilityLabel={accessibilityLabel}
      {...webThumb}
    />
  );
}

export function IconTile({
  icon,
  color,
  background,
  size = 40,
}: {
  icon: IconName;
  color: string;
  background: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size * 0.46} color={color} strokeWidth={2} />
    </View>
  );
}

export function Avatar({
  initials,
  size = 44,
  onPress,
  accessibilityLabel,
}: {
  initials: string;
  size?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const body = (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text
        style={[styles.avatarText, { fontSize: Math.round(size * 0.36), color: colors.accent }]}
        allowFontScaling={false}
      >
        {initials}
      </Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? 'Open profile'}
      style={({ pressed }) => pressed && styles.pressedFade}
    >
      {body}
    </Pressable>
  );
}

type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'brand';

function toneColors(colors: Palette, tone: Tone) {
  switch (tone) {
    case 'success':
      return { fg: colors.success, bg: colors.successMuted };
    case 'warning':
      return { fg: colors.warning, bg: colors.warningMuted };
    case 'error':
      return { fg: colors.error, bg: colors.errorMuted };
    case 'info':
      return { fg: colors.info, bg: colors.infoMuted };
    case 'brand':
      return { fg: colors.accent, bg: colors.primaryMuted };
    default:
      return { fg: colors.textSecondary, bg: colors.backgroundSecondary };
  }
}

/** Small rounded label for states such as "Verified" or "Default". */
export function Badge({
  label,
  tone = 'neutral',
  icon,
  style,
}: {
  label: string;
  tone?: Tone;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const palette = toneColors(colors, tone);
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      {icon ? <Icon name={icon} size={12} color={palette.fg} strokeWidth={2.2} /> : null}
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

/**
 * Inline feedback for a whole form or screen: an error from the server, a
 * warning about stale data, or a confirmation.
 */
export function InlineAlert({
  tone = 'error',
  title,
  message,
  actionLabel,
  onAction,
  style,
}: {
  tone?: Exclude<Tone, 'neutral' | 'brand'>;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const palette = toneColors(colors, tone);
  const icon: IconName =
    tone === 'success' ? 'checkCircle' : tone === 'info' ? 'info' : 'alert';
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      style={[styles.alert, { backgroundColor: palette.bg }, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon name={icon} size={18} color={palette.fg} strokeWidth={2} />
      <View style={styles.flex}>
        {title ? <Text style={[styles.alertTitle, { color: palette.fg }]}>{title}</Text> : null}
        <Text style={[styles.alertText, { color: title ? colors.textSecondary : palette.fg }]}>
          {message}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            onPress={() => {
              haptics.light();
              onAction();
            }}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.alertAction, pressed && styles.pressedFade]}
          >
            <Text style={[styles.alertActionText, { color: palette.fg }]}>{actionLabel}</Text>
            <Icon name="arrowRight" size={14} color={palette.fg} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/* Lists                                                                      */
/* -------------------------------------------------------------------------- */

/** Card that holds a stack of rows separated by inset hairlines. */
export function ListGroup({
  children,
  style,
  inset = 62,
  animateIn = false,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Where the hairline between rows starts; aligns with the row text. */
  inset?: number;
  /** Rows rise in one after another; rows added later (a new filter) do too. */
  animateIn?: boolean;
  delay?: number;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  const styles = useThemedStyles(createStyles);
  return (
    <Card padded={false} style={[styles.listGroup, style]}>
      {items.map((child, index) => {
        const key = React.isValidElement(child) && child.key != null ? child.key : index;
        const divider =
          index > 0 ? <View style={[styles.listDivider, { marginLeft: inset }]} /> : null;
        return animateIn ? (
          <Animated.View key={key} entering={enterUp(index, delay)}>
            {divider}
            {child}
          </Animated.View>
        ) : (
          <React.Fragment key={key}>
            {divider}
            {child}
          </React.Fragment>
        );
      })}
    </Card>
  );
}

export function ListRow({
  icon,
  iconColor,
  iconBackground,
  leading,
  title,
  subtitle,
  value,
  trailing,
  onPress,
  destructive,
  accessibilityLabel,
  accessibilityHint,
  showChevron,
}: {
  icon?: IconName;
  iconColor?: string;
  iconBackground?: string;
  /** Replaces the icon tile, e.g. with a network badge. */
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Defaults to true for pressable rows without a custom trailing slot. */
  showChevron?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const chevron = showChevron ?? !!onPress;
  const content = (
    <>
      {leading ??
        (icon ? (
          <IconTile
            icon={icon}
            size={34}
            color={iconColor ?? (destructive ? colors.error : colors.textSecondary)}
            background={
              iconBackground ?? (destructive ? colors.errorMuted : colors.backgroundSecondary)
            }
          />
        ) : null)}
      <View style={styles.flex}>
        <Text
          style={[styles.rowTitle, destructive && { color: colors.error }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? (
        <View style={styles.rowTrailing}>
          {value ? (
            <Text style={styles.rowValue} numberOfLines={1}>
              {value}
            </Text>
          ) : null}
          {chevron ? (
            <Icon name="chevronForward" size={16} color={colors.textMuted} strokeWidth={2} />
          ) : null}
        </View>
      )}
    </>
  );

  if (!onPress) {
    return (
      <View
        style={styles.row}
        accessible
        accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {content}
    </Pressable>
  );
}

/** Label/value pair for read-only detail lists (envelope details, review). */
export function DetailRow({
  label,
  value,
  trailing,
  emphasis,
}: {
  label: string;
  value: string;
  trailing?: React.ReactNode;
  emphasis?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.detailRow} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text style={styles.detailLabel}>{label}</Text>
      <View style={styles.detailValueWrap}>
        <Text
          style={[styles.detailValue, emphasis && styles.detailValueEmphasis]}
          numberOfLines={2}
        >
          {value}
        </Text>
        {trailing}
      </View>
    </View>
  );
}

/** Row of outlined pills for filtering a list; the selected one is filled. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.chips, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (selected) return;
              haptics.light();
              onChange(option.value);
            }}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.chip,
              selected && styles.chipActive,
              pressed && !selected && styles.chipPressed,
            ]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string; icon?: IconName; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.segment, style]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (selected) return;
              haptics.light();
              onChange(option.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
              option.count !== undefined ? `${option.label}, ${option.count}` : option.label
            }
            style={[styles.segmentItem, selected && styles.segmentItemActive]}
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                size={14}
                color={selected ? colors.text : colors.textMuted}
              />
            ) : null}
            <Text style={[styles.segmentLabel, selected && styles.segmentLabelActive]}>
              {option.label}
            </Text>
            {option.count !== undefined ? (
              <View style={[styles.segmentCount, selected && styles.segmentCountActive]}>
                <Text style={[styles.segmentCountText, selected && styles.segmentCountTextActive]}>
                  {option.count}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* States                                                                     */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  actionIcon = 'plus',
  bare,
}: {
  icon: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: IconName;
  /** Renders without the card frame, for use inside another container. */
  bare?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const inner = (
    <>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={24} color={colors.textSecondary} strokeWidth={1.9} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            haptics.light();
            onAction();
          }}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.emptyAction,
            pressed && { backgroundColor: colors.primaryDark },
          ]}
        >
          <Icon name={actionIcon} size={16} color={colors.onPrimary} strokeWidth={2.2} />
          <Text style={styles.emptyActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </>
  );
  if (bare) return <View style={styles.empty}>{inner}</View>;
  return <Card style={styles.empty}>{inner}</Card>;
}

/** Centered, width-capped column used by every scrolling screen. */
export const screenContent: ViewStyle = {
  paddingHorizontal: layout.screenPadding,
  maxWidth: layout.maxContentWidth,
  width: '100%',
  alignSelf: 'center',
};

/** Narrower column for single-purpose forms. */
export const formContent: ViewStyle = {
  paddingHorizontal: layout.screenPadding,
  maxWidth: layout.maxFormWidth,
  width: '100%',
  alignSelf: 'center',
};

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressedFade: { opacity: 0.6 },
    disabled: { opacity: 0.4 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    cardPadded: {
      padding: spacing.lg,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },

    screenHeader: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: spacing.md,
      marginBottom: spacing.xl,
    },
    screenHeaderTrailing: {
      paddingBottom: 2,
    },
    screenTitle: {
      ...type.display,
      color: colors.text,
    },
    screenSubtitle: {
      ...type.callout,
      color: colors.textSecondary,
      marginTop: spacing.xs,
    },

    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      marginBottom: spacing.lg,
    },
    topBarSide: {
      width: 64,
      flexDirection: 'row',
      alignItems: 'center',
    },
    topBarSideEnd: {
      justifyContent: 'flex-end',
    },
    topBarTitle: {
      ...type.cardTitle,
      flex: 1,
      textAlign: 'center',
      color: colors.text,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    sectionTitle: {
      ...type.sectionTitle,
      color: colors.text,
    },
    sectionAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingVertical: spacing.xs,
    },
    sectionActionText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.accent,
    },
    groupLabel: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      marginLeft: spacing.xs,
    },
    groupFooter: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: spacing.sm,
      marginHorizontal: spacing.xs,
    },

    iconButton: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonSurface: {
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    iconButtonInk: {
      backgroundColor: colors.inkControl,
    },
    iconButtonPressed: {
      backgroundColor: colors.backgroundSecondary,
    },
    iconButtonDot: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      borderWidth: 1.5,
      borderColor: colors.surface,
    },

    avatar: {
      backgroundColor: colors.primaryMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontFamily: fontFamily.semibold,
      letterSpacing: 0.3,
    },

    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radius.pill,
    },
    badgeText: {
      fontFamily: fontFamily.semibold,
      fontSize: 11,
      lineHeight: 14,
    },

    alert: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
      padding: spacing.md + 2,
      borderRadius: radius.md,
    },
    alertTitle: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      marginBottom: 2,
    },
    alertText: {
      ...type.caption,
      fontFamily: fontFamily.medium,
    },
    alertAction: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
      marginTop: spacing.sm,
    },
    alertActionText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
    },

    listGroup: {
      overflow: 'hidden',
    },
    listDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      minHeight: 56,
    },
    rowPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    rowTitle: {
      ...type.bodyMedium,
      color: colors.text,
    },
    rowSubtitle: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: 1,
    },
    rowTrailing: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      maxWidth: '50%',
    },
    rowValue: {
      ...type.caption,
      fontFamily: fontFamily.regular,
      color: colors.textSecondary,
    },

    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md + 2,
    },
    detailLabel: {
      ...type.callout,
      color: colors.textSecondary,
      flexShrink: 0,
    },
    detailValueWrap: {
      flex: 1,
      justifyContent: 'flex-end',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    detailValue: {
      ...type.callout,
      fontFamily: fontFamily.medium,
      color: colors.text,
      textAlign: 'right',
      flexShrink: 1,
    },
    detailValueEmphasis: {
      fontFamily: fontFamily.semibold,
    },

    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    chip: {
      height: 32,
      paddingHorizontal: 14,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipPressed: {
      backgroundColor: colors.backgroundSecondary,
    },
    chipText: {
      ...type.caption,
      color: colors.text,
    },
    chipTextActive: {
      color: colors.onPrimary,
    },

    segment: {
      flexDirection: 'row',
      padding: 3,
      borderRadius: radius.md,
      backgroundColor: colors.backgroundSecondary,
    },
    segmentItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 36,
      borderRadius: radius.sm + 1,
    },
    segmentItemActive: {
      backgroundColor: colors.control,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
    segmentLabel: {
      ...type.caption,
      color: colors.textMuted,
    },
    segmentLabelActive: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    segmentCount: {
      minWidth: 20,
      paddingHorizontal: 5,
      height: 18,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.border,
    },
    segmentCountActive: {
      backgroundColor: colors.primary,
    },
    segmentCountText: {
      fontFamily: fontFamily.semibold,
      fontSize: 11,
      lineHeight: 14,
      color: colors.textSecondary,
    },
    segmentCountTextActive: {
      color: colors.onPrimary,
    },

    empty: {
      alignItems: 'center',
      paddingVertical: spacing.xxxl,
      paddingHorizontal: spacing.xl,
      gap: spacing.xs,
    },
    emptyIcon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundSecondary,
      marginBottom: spacing.sm,
    },
    emptyTitle: {
      ...type.cardTitle,
      color: colors.text,
      textAlign: 'center',
    },
    emptyBody: {
      ...type.callout,
      color: colors.textSecondary,
      textAlign: 'center',
      maxWidth: 300,
    },
    emptyAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs + 2,
      marginTop: spacing.lg,
      paddingHorizontal: spacing.lg,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    emptyActionText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.onPrimary,
    },
  });
