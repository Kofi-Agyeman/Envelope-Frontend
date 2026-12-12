import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { TELCO_LABELS } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { useAuth } from '@/store/auth';

type Props = {
  compact?: boolean;
};

/**
 * Standing reminder of Envelope's defining behaviour: creating an envelope
 * does not move money. It names the active network's wallet so the promise is
 * concrete.
 */
export function MoneySafetyNote({ compact }: Props) {
  const { colors } = useTheme();
  const { selectedTelco: telco } = useAuth();
  const styles = useThemedStyles(createStyles);
  const wallet = telco ? TELCO_LABELS[telco].wallet : 'mobile money';

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <Icon name="shield" size={16} color={colors.success} strokeWidth={2} />
      <Text style={styles.text}>
        Your money stays in your {wallet} wallet until the recipient claims it.
      </Text>
    </View>
  );
}

/** Card that frames the create-envelope composer. */
export function HeroShell({ children }: { children: React.ReactNode }) {
  const { shadows } = useTheme();
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.shell, shadows.card]}>{children}</View>;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    shell: {
      borderRadius: radius.xxl,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm + 2,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.md,
      backgroundColor: colors.backgroundSecondary,
    },
    rowCompact: {
      backgroundColor: 'transparent',
      paddingHorizontal: 0,
      justifyContent: 'center',
    },
    text: {
      ...type.meta,
      fontFamily: fontFamily.medium,
      color: colors.textSecondary,
      flexShrink: 1,
    },
  });

export default MoneySafetyNote;
