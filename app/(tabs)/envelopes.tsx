import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { enterUp, useCountUp } from '@/components/motion';
import { EnvelopeCard } from '@/components/EnvelopeCard';
import { SkeletonCard } from '@/components/Skeleton';
import {
  Card,
  EmptyState,
  IconButton,
  ListGroup,
  ScreenHeader,
  SegmentedControl,
  screenContent,
} from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { formatMoney } from '@/utils/format';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import type { Envelope } from '@/types';

type Filter = 'all' | 'active' | 'completed' | 'closed';

const ACTIVE_STATUSES: Envelope['status'][] = [
  'waiting',
  'claimed',
  'processing',
];
const CLOSED_STATUSES: Envelope['status'][] = ['expired', 'failed'];

const EMPTY_COPY: Record<Filter, { title: string; body: string }> = {
  all: {
    title: 'No envelopes yet',
    body: 'Create an envelope and share its link. The money only moves once someone claims it.',
  },
  active: {
    title: 'Nothing waiting',
    body: 'Envelopes that are still waiting to be claimed or paid out will show up here.',
  },
  completed: {
    title: 'No completed envelopes',
    body: 'Once a recipient claims an envelope and the payment lands, it appears here.',
  },
  closed: {
    title: 'Nothing expired or failed',
    body: 'Envelopes that expired unclaimed or could not be paid will show up here.',
  },
};

export default function EnvelopesScreen() {
  const { colors, statusColors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { preferences } = useAuth();
  const { envelopes, loadingEnvelopes, refreshAll } = useData();
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const groups = useMemo(() => {
    const active = envelopes.filter((e) => ACTIVE_STATUSES.includes(e.status));
    const completed = envelopes.filter((e) => e.status === 'completed');
    const closed = envelopes.filter((e) => CLOSED_STATUSES.includes(e.status));
    return { all: envelopes, active, completed, closed };
  }, [envelopes]);

  const filtered = groups[filter];
  const activeValue = groups.active.reduce((sum, e) => sum + e.amount, 0);
  const completedValue = groups.completed.reduce((sum, e) => sum + e.amount, 0);
  const hide = preferences.hideBalance;
  const money = (v: number) => (hide ? 'GH₵ ••••' : formatMoney(v));
  const shownActive = useCountUp(activeValue);
  const shownCompleted = useCountUp(completedValue);

  const goCreate = () => router.push('/(tabs)');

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
        title="Envelopes"
        subtitle="Every link you have shared and where it stands."
        trailing={
          <IconButton
            icon="plus"
            variant="primary"
            size={42}
            onPress={goCreate}
            accessibilityLabel="Create an envelope"
          />
        }
      />

      <Animated.View entering={enterUp(0)}>
        <Card style={styles.summary}>
          <View style={styles.summaryTop}>
            <View style={styles.flex}>
              <Text style={styles.summaryLabel}>Awaiting claim</Text>
              <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
                {money(shownActive)}
              </Text>
            </View>
          </View>
          <Text style={styles.summaryMeta}>
            {groups.active.length > 0
              ? 'Still in your wallet until each envelope is claimed.'
              : 'Nothing is waiting to be claimed right now.'}
          </Text>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <SummaryStat label="Open" value={String(groups.active.length)} dot={statusColors.waiting.fg} />
            <SummaryStat label="Delivered" value={money(shownCompleted)} dot={colors.success} />
            <SummaryStat label="Total sent" value={String(envelopes.length)} dot={colors.textMuted} />
          </View>
        </Card>
      </Animated.View>

      <SegmentedControl<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Open', count: groups.active.length },
          { value: 'completed', label: 'Done', count: groups.completed.length },
          { value: 'closed', label: 'Closed', count: groups.closed.length },
        ]}
        style={styles.filters}
      />

      {loadingEnvelopes && envelopes.length === 0 ? (
        <ListGroup>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </ListGroup>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="envelope"
          title={EMPTY_COPY[filter].title}
          body={EMPTY_COPY[filter].body}
          actionLabel={filter === 'all' ? 'Create an envelope' : undefined}
          onAction={filter === 'all' ? goCreate : undefined}
        />
      ) : (
        <ListGroup inset={70} animateIn delay={120}>
          {filtered.map((envelope) => (
            <EnvelopeCard
              key={envelope.id}
              envelope={envelope}
              onPress={() => router.push(`/envelope/${envelope.id}`)}
            />
          ))}
        </ListGroup>
      )}
    </ScrollView>
  );
}

function SummaryStat({ label, value, dot }: { label: string; value: string; dot: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.summaryStat} accessible accessibilityLabel={`${label}, ${value}`}>
      <View style={styles.summaryStatHead}>
        <View style={[styles.summaryDot, { backgroundColor: dot }]} />
        <Text style={styles.summaryStatLabel}>{label}</Text>
      </View>
      <Text style={styles.summaryStatValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: { flex: 1 },
    summary: {
      padding: spacing.xl,
    },
    summaryTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    summaryLabel: {
      ...type.caption,
      color: colors.textSecondary,
    },
    summaryValue: {
      ...type.amount,
      ...tabularNums,
      color: colors.text,
      marginTop: spacing.xs,
    },
    summaryMeta: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: spacing.xs,
    },
    summaryDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: spacing.lg,
    },
    summaryRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    summaryStat: {
      flex: 1,
      gap: 3,
    },
    summaryStatHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    summaryDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    summaryStatLabel: {
      ...type.meta,
      color: colors.textMuted,
    },
    summaryStatValue: {
      ...type.cardTitle,
      ...tabularNums,
      fontFamily: fontFamily.bold,
      color: colors.text,
    },
    filters: {
      marginTop: spacing.xl,
      marginBottom: spacing.lg,
    },
  });
