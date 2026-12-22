import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/components/Icon';
import { Icon } from '@/components/Icon';
import { SkeletonCard } from '@/components/Skeleton';
import {
  EmptyState,
  GroupLabel,
  IconTile,
  ListGroup,
  ScreenHeader,
  screenContent,
} from '@/components/ui';
import type { Palette, StatusKey } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { dayLabel, formatMoney, formatTime } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import type { ActivityEvent, ActivityEventType } from '@/types';

const META: Record<
  ActivityEventType,
  { icon: IconName; status: StatusKey }
> = {
  envelope_created: { icon: 'envelope', status: 'waiting' },
  envelope_claimed: { icon: 'profile', status: 'claimed' },
  payment_processing: { icon: 'sync', status: 'processing' },
  payment_completed: { icon: 'checkCircle', status: 'completed' },
  envelope_expired: { icon: 'clock', status: 'expired' },
  payment_failed: { icon: 'alert', status: 'failed' },
};

type Group = { label: string; events: ActivityEvent[] };

export default function ActivityScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activity, loadingActivity, refreshAll } = useData();
  const [refreshing, setRefreshing] = useState(false);

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, ActivityEvent[]>();
    for (const event of activity) {
      const key = dayLabel(event.createdAt);
      const existing = map.get(key);
      if (existing) existing.push(event);
      else map.set(key, [event]);
    }
    return Array.from(map.entries()).map(([label, events]) => ({ label, events }));
  }, [activity]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAll]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        screenContent,
        { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxxl },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />
      }
    >
      <ScreenHeader
        title="Activity"
        subtitle="What happened to your envelopes, newest first."
      />

      {loadingActivity && activity.length === 0 ? (
        <ListGroup>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </ListGroup>
      ) : groups.length === 0 ? (
        <EmptyState
          icon="activity"
          title="No activity yet"
          body="When a recipient claims an envelope or a payment completes, it shows up here."
        />
      ) : (
        groups.map((group, groupIndex) => (
          <View key={group.label} style={styles.group}>
            <GroupLabel>{group.label}</GroupLabel>
            <ListGroup inset={70} animateIn delay={groupIndex * 120}>
              {group.events.map((event) => (
                <ActivityRow
                  key={event.id}
                  event={event}
                  onPress={
                    event.envelopeId
                      ? () => router.push(`/envelope/${event.envelopeId}`)
                      : undefined
                  }
                />
              ))}
            </ListGroup>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function ActivityRow({
  event,
  onPress,
}: {
  event: ActivityEvent;
  onPress?: () => void;
}) {
  const { statusColors, colors } = useTheme();
  const { preferences } = useAuth();
  const styles = useThemedStyles(createStyles);
  const meta = META[event.type];
  const palette = statusColors[meta.status];
  const positive = event.type === 'payment_completed';
  const muted = event.type === 'envelope_expired' || event.type === 'payment_failed';
  const amount =
    event.amount === null
      ? null
      : preferences.hideBalance
        ? 'GH₵ ••••'
        : formatMoney(event.amount);

  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              haptics.light();
              onPress();
            }
          : undefined
      }
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${event.title}, ${event.subtitle}${amount ? `, ${amount}` : ''}, ${formatTime(event.createdAt)}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <IconTile icon={meta.icon} size={42} color={palette.fg} background={palette.bg} />

      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.rowSubtitle} numberOfLines={1}>
          {event.subtitle}
        </Text>
      </View>

      <View style={styles.rowTrailing}>
        <View style={styles.rowTrailingText}>
          {amount ? (
            <Text
              style={[
                styles.rowAmount,
                positive && { color: colors.success },
                muted && styles.rowAmountMuted,
              ]}
            >
              {amount}
            </Text>
          ) : null}
          <Text style={styles.rowTime}>{formatTime(event.createdAt)}</Text>
        </View>
        {onPress ? (
          <Icon name="chevronForward" size={14} color={colors.textMuted} strokeWidth={2} />
        ) : null}
      </View>
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    group: {
      marginBottom: spacing.xl,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md + 2,
    },
    rowPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    rowBody: {
      flex: 1,
      gap: 3,
    },
    rowTitle: {
      ...type.cardTitle,
      color: colors.text,
    },
    rowSubtitle: {
      ...type.meta,
      color: colors.textMuted,
    },
    rowTrailing: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    rowTrailingText: {
      alignItems: 'flex-end',
      gap: 3,
    },
    rowTime: {
      ...type.meta,
      ...tabularNums,
      color: colors.textMuted,
    },
    rowAmount: {
      ...type.cardTitle,
      ...tabularNums,
      fontFamily: fontFamily.bold,
      color: colors.text,
    },
    rowAmountMuted: {
      color: colors.textMuted,
      textDecorationLine: 'line-through',
    },
  });
