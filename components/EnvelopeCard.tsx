import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconTile } from '@/components/ui';
import type { IconName } from '@/components/Icon';
import { spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { countdownLabel, formatMoney, relativeTime } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { statusDescription, statusLabel } from './StatusBadge';
import type { Envelope } from '@/types';

type Props = {
  envelope: Envelope;
  onPress?: (envelope: Envelope) => void;
  /** Kept for API compatibility; rows no longer stagger in. */
  index?: number;
  compact?: boolean;
};

export const iconForStatus: Record<Envelope['status'], IconName> = {
  waiting: 'envelope',
  claimed: 'profile',
  processing: 'sync',
  completed: 'checkCircle',
  expired: 'clock',
  failed: 'alert',
};

/**
 * A transaction-style row: status icon, envelope name and state on the left,
 * amount and time remaining on the right. Designed to sit inside a `ListGroup`.
 */
export function EnvelopeCard({ envelope, onPress, compact }: Props) {
  const { statusColors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const palette = statusColors[envelope.status];
  const muted = envelope.status === 'expired' || envelope.status === 'failed';
  const open = envelope.status === 'waiting' || envelope.status === 'claimed';
  const title = envelope.recipientName ?? `Envelope ${envelope.code}`;
  const trailingMeta =
    open && envelope.expiresAt
      ? countdownLabel(envelope.expiresAt)
      : relativeTime(envelope.createdAt);

  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress?.(envelope);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatMoney(envelope.amount)}, ${statusDescription[envelope.status]}, ${relativeTime(envelope.createdAt)}`}
      accessibilityHint="Opens envelope details"
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, pressed && styles.rowPressed]}
    >
      <IconTile
        icon={iconForStatus[envelope.status]}
        size={42}
        color={palette.fg}
        background={palette.bg}
      />

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.metaRow}>
          <View style={[styles.dot, { backgroundColor: palette.fg }]} />
          <Text style={styles.meta} numberOfLines={1}>
            <Text style={[styles.status, { color: palette.fg }]}>
              {statusLabel[envelope.status]}
            </Text>
            {` · ${relativeTime(envelope.createdAt)}`}
          </Text>
        </View>
      </View>

      <View style={styles.trailing}>
        <Text style={[styles.amount, muted && styles.amountMuted]} numberOfLines={1}>
          {formatMoney(envelope.amount)}
        </Text>
        {open ? <Text style={styles.trailingMeta}>{trailingMeta}</Text> : null}
      </View>
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md + 2,
    },
    rowCompact: {
      paddingVertical: spacing.md,
    },
    rowPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    body: {
      flex: 1,
      gap: 3,
    },
    title: {
      ...type.cardTitle,
      color: colors.text,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    meta: {
      ...type.meta,
      color: colors.textMuted,
      flexShrink: 1,
    },
    status: {
      fontFamily: fontFamily.semibold,
    },
    trailing: {
      alignItems: 'flex-end',
      gap: 3,
    },
    amount: {
      ...type.cardTitle,
      ...tabularNums,
      fontFamily: fontFamily.bold,
      color: colors.text,
    },
    amountMuted: {
      color: colors.textMuted,
      textDecorationLine: 'line-through',
    },
    trailingMeta: {
      ...type.meta,
      ...tabularNums,
      color: colors.textMuted,
    },
  });

export default EnvelopeCard;
