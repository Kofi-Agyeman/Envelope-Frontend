import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { StatusKey } from '@/constants/theme';
import { useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily } from '@/constants/typography';

export const statusLabel: Record<StatusKey, string> = {
  waiting: 'Active',
  claimed: 'Pending Verification',
  processing: 'Processing',
  completed: 'Claimed',
  expired: 'Expired',
  failed: 'Failed',
};

export const statusDescription: Record<StatusKey, string> = {
  waiting: 'Waiting for recipient',
  claimed: 'Recipient identified',
  processing: 'Payment processing',
  completed: 'Claimed and paid out',
  expired: 'Expired',
  failed: 'Could not be completed',
};

type Props = {
  status: StatusKey;
  label?: string;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
};

export function StatusBadge({ status, label, style, size = 'md' }: Props) {
  const { statusColors } = useTheme();
  const palette = statusColors[status];

  return (
    <View
      style={[
        styles.badge,
        size === 'sm' && styles.badgeSm,
        { backgroundColor: palette.bg },
        style,
      ]}
    >
      <Text style={[styles.text, size === 'sm' && styles.textSm, { color: palette.fg }]}>
        {label ?? statusLabel[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeSm: {
    paddingHorizontal: spacing.sm - 1,
    paddingVertical: 2,
  },
  text: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  textSm: {
    fontSize: 11,
    lineHeight: 14,
  },
});

export default StatusBadge;
