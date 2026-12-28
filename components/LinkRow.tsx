import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { enterUp, useCountUp } from '@/components/motion';
import { Card } from '@/components/ui';
import { spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { TELCO_LABELS, type Palette } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useAuth } from '@/store/auth';
import { useTheme, useThemedStyles } from '@/store/theme';
import { expiresInLabel, formatDateTime, formatMoney } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { displayLink } from '@/utils/share';
import type { Envelope } from '@/types';

const MASK = 'GH₵ ••••';

export const OPEN_STATUSES: Envelope['status'][] = ['waiting', 'claimed', 'processing'];
export const isOpen = (envelope: Envelope) => OPEN_STATUSES.includes(envelope.status);

/** Everything a list row says about an envelope, worked out from its status. */
function describe(envelope: Envelope, now: number) {
  const { code, status, recipientName, telco, createdAt } = envelope;
  const when = formatDateTime(createdAt);
  switch (status) {
    case 'completed':
      return {
        title: recipientName ? `Link claimed by ${recipientName}` : `Link ${code} claimed`,
        meta: `From ${telco ? TELCO_LABELS[telco].wallet : 'your wallet'}`,
        aside: when,
        note: '+ Claimed',
      };
    case 'expired':
      return { title: `Link ${code} expired`, meta: 'Never claimed', aside: when, note: 'Not sent' };
    case 'failed':
      return { title: `Link ${code} failed`, meta: 'Payment not completed', aside: when, note: 'Not sent' };
    default:
      return {
        title: `Link: Envelope ${code}`,
        meta: envelope.shareUrl ? displayLink(envelope.shareUrl) : when,
        aside: status === 'processing' ? null : expiresInLabel(envelope.expiresAt, now),
        note: null,
      };
  }
}

/**
 * One envelope in a plain list: a link tile, its status, what happened, and
 * the amount. Live links lead somewhere, so they carry a chevron; finished
 * ones say how they ended instead.
 */
export function LinkRow({
  envelope,
  now,
  onPress,
}: {
  envelope: Envelope;
  now: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { preferences } = useAuth();
  const styles = useThemedStyles(createStyles);
  const { title, meta, aside, note } = describe(envelope, now);
  const open = isOpen(envelope);
  const claimed = envelope.status === 'completed';
  const amount = preferences.hideBalance ? MASK : formatMoney(envelope.amount);

  return (
    <Pressable
      onPress={() => {
        haptics.light();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={[title, amount, meta, aside].filter(Boolean).join(', ')}
      accessibilityHint="Opens envelope details"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.tile}>
        <Icon name="link" size={19} color={colors.textSecondary} strokeWidth={1.8} />
        {claimed ? (
          <View style={styles.tileCheck}>
            <Icon name="check" size={8} color={colors.background} strokeWidth={4} />
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <StatusBadge status={envelope.status} size="sm" />
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.meta, styles.metaShrink]} numberOfLines={1}>
            {meta}
          </Text>
          {aside ? (
            <Text style={[styles.meta, styles.metaFixed]} numberOfLines={1}>{`\u00A0•\u00A0${aside}`}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.trailing}>
        <Text style={[styles.amount, note === 'Not sent' && styles.amountMuted]} numberOfLines={1}>
          {amount}
        </Text>
        {note ? <Text style={[styles.note, claimed && styles.noteClaimed]}>{note}</Text> : null}
      </View>
      {open ? <Icon name="chevronForward" size={16} color={colors.textMuted} strokeWidth={1.9} /> : null}
    </Pressable>
  );
}

/** Rows separated by full-width hairlines, straight on the page. */
export function LinkList({
  envelopes,
  onOpen,
  delay = 0,
}: {
  envelopes: Envelope[];
  onOpen: (envelope: Envelope) => void;
  delay?: number;
}) {
  const styles = useThemedStyles(createStyles);
  const now = useNow();
  return (
    <View>
      {envelopes.map((envelope, index) => (
        <Animated.View key={envelope.id} entering={enterUp(index, delay)}>
          {index > 0 ? <View style={styles.separator} /> : null}
          <LinkRow envelope={envelope} now={now} onPress={() => onOpen(envelope)} />
        </Animated.View>
      ))}
    </View>
  );
}

/** Placeholder rows in the shape of `LinkList` while the first load runs. */
export function LinkListSkeleton({ rows = 3 }: { rows?: number }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i}>
          {i > 0 ? <View style={styles.separator} /> : null}
          <View style={styles.row}>
            <Skeleton width={34} height={34} radiusOverride={8} />
            <View style={[styles.body, styles.skeletonBody]}>
              <Skeleton width={52} height={14} radiusOverride={7} />
              <Skeleton width={150} height={12} />
              <Skeleton width={110} height={10} />
            </View>
            <Skeleton width={66} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Totals for every link: still open, claimed, and expired. */
export function LinkSummary({ envelopes }: { envelopes: Envelope[] }) {
  const { colors } = useTheme();
  const { preferences } = useAuth();
  const styles = useThemedStyles(createStyles);
  const open = envelopes.filter(isOpen);
  const claimed = envelopes.filter((e) => e.status === 'completed');
  const expired = envelopes.filter((e) => e.status === 'expired').length;
  const total = (list: Envelope[]) => list.reduce((sum, e) => sum + e.amount, 0);
  const openTotal = useCountUp(total(open), 800);
  const claimedTotal = useCountUp(total(claimed), 800);
  const money = (value: number) => (preferences.hideBalance ? MASK : formatMoney(value));
  const links = (count: number) => (count === 1 ? 'Link' : 'Links');

  return (
    <Card style={styles.summary}>
      <Text style={styles.summaryTitle} accessibilityRole="header">
        Link Transfers Summary
      </Text>
      <View style={styles.summaryRow}>
        <SummaryStat
          value={money(openTotal)}
          label={`${open.length} Active ${links(open.length)}`}
          dot={colors.dotActive}
        />
        <View style={styles.summaryDivider} />
        <SummaryStat
          value={money(claimedTotal)}
          label={`${claimed.length} Claimed ${links(claimed.length)}`}
          dot={colors.dotClaimed}
        />
        <View style={styles.summaryDivider} />
        <SummaryStat value={String(expired)} label="Expired" dot={colors.dotClosed} narrow />
      </View>
    </Card>
  );
}

function SummaryStat({
  value,
  label,
  dot,
  narrow,
}: {
  value: string;
  label: string;
  dot: string;
  narrow?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View
      style={[styles.stat, narrow && styles.statNarrow]}
      accessible
      accessibilityLabel={`${label}, ${value}`}
    >
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <View style={styles.statLabelRow}>
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text style={styles.statLabel} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md + 1,
    },
    rowPressed: {
      opacity: 0.6,
    },
    separator: {
      height: 1,
      backgroundColor: colors.border,
    },
    tile: {
      alignSelf: 'flex-start',
      width: 34,
      height: 34,
      borderRadius: 7,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundSecondary,
      marginRight: spacing.xs,
    },
    tileCheck: {
      position: 'absolute',
      right: -4,
      bottom: -4,
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.textMuted,
    },
    body: {
      flex: 1,
      gap: 3,
    },
    skeletonBody: {
      gap: 7,
    },
    title: {
      ...type.cardTitle,
      fontFamily: fontFamily.medium,
      color: colors.text,
    },
    metaRow: {
      flexDirection: 'row',
    },
    meta: {
      ...type.meta,
      fontSize: 11.5,
      color: colors.textSecondary,
    },
    metaShrink: {
      flexShrink: 1,
    },
    metaFixed: {
      flexShrink: 0,
    },
    trailing: {
      alignItems: 'flex-end',
      gap: 2,
    },
    amount: {
      ...type.cardTitle,
      ...tabularNums,
      fontFamily: fontFamily.medium,
      color: colors.text,
    },
    amountMuted: {
      color: colors.textMuted,
    },
    note: {
      ...type.meta,
      fontSize: 11.5,
      color: colors.textMuted,
    },
    noteClaimed: {
      fontFamily: fontFamily.medium,
      color: colors.success,
    },
    summary: {
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.lg,
    },
    summaryTitle: {
      ...type.sectionTitle,
      color: colors.text,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      marginTop: spacing.md,
    },
    summaryDivider: {
      width: 1,
      backgroundColor: colors.border,
      marginHorizontal: spacing.md,
    },
    stat: {
      flexGrow: 1.3,
      flexShrink: 1,
      flexBasis: 0,
      gap: 3,
    },
    statNarrow: {
      flexGrow: 0.72,
    },
    statValue: {
      ...type.headline,
      ...tabularNums,
      fontSize: 16,
      color: colors.text,
    },
    statLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    statLabel: {
      ...type.meta,
      fontSize: 11,
      color: colors.textSecondary,
      flexShrink: 1,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
  });
