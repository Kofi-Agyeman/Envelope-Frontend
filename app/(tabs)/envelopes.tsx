import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EnvelopeTile } from '@/components/EnvelopeTile';
import { isOpen } from '@/components/LinkRow';
import { Skeleton } from '@/components/Skeleton';
import { enterUp } from '@/components/motion';
import { EmptyState, FilterChips, IconButton, ScreenHeader, screenContent } from '@/components/ui';
import { layout, radius, spacing } from '@/constants/layout';
import type { Palette } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useData } from '@/store/data';
import { useThemedStyles, useTheme } from '@/store/theme';
import type { Envelope } from '@/types';

type Filter = 'all' | 'active' | 'claimed' | 'ended';

const MATCHES: Record<Filter, (envelope: Envelope) => boolean> = {
  all: () => true,
  active: isOpen,
  claimed: (e) => e.status === 'completed',
  ended: (e) => e.status === 'expired' || e.status === 'failed',
};

const EMPTY_COPY: Record<Filter, { title: string; body: string }> = {
  all: {
    title: 'No envelopes yet',
    body: 'Create an envelope and share its link. The money only moves once someone claims it.',
  },
  active: {
    title: 'Nothing waiting',
    body: 'Envelopes that are still waiting to be claimed or paid out show up here.',
  },
  claimed: {
    title: 'None claimed yet',
    body: 'Once someone claims an envelope and the payment lands, it appears here.',
  },
  ended: {
    title: 'Nothing expired',
    body: 'Envelopes that expired unclaimed or could not be paid show up here.',
  },
};

/** Pairs items up so the grid keeps two equal columns, even on the last row. */
function pairs<T>(items: T[]): (T | null)[][] {
  const rows: (T | null)[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], items[i + 1] ?? null]);
  return rows;
}

export default function EnvelopesScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { envelopes, loadingEnvelopes, refreshAll } = useData();
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const now = useNow();

  const shown = envelopes.filter(MATCHES[filter]);
  const create = () => router.push('/send');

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
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + layout.tabBarClearance },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />
      }
    >
      <ScreenHeader
        title="Envelopes"
        trailing={
          <IconButton
            icon="plus"
            variant="primary"
            size={36}
            onPress={create}
            accessibilityLabel="Create an envelope"
          />
        }
      />
      <FilterChips<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Active' },
          { value: 'claimed', label: 'Claimed' },
          { value: 'ended', label: 'Expired' },
        ]}
      />

      <View key={filter} style={styles.grid}>
        {loadingEnvelopes && envelopes.length === 0 ? (
          [0, 1].map((row) => (
            <View key={row} style={styles.row}>
              <Skeleton style={styles.skeleton} height={150} radiusOverride={radius.xl} />
              <Skeleton style={styles.skeleton} height={150} radiusOverride={radius.xl} />
            </View>
          ))
        ) : shown.length === 0 ? (
          <EmptyState
            bare
            icon="envelope"
            title={EMPTY_COPY[filter].title}
            body={EMPTY_COPY[filter].body}
            actionLabel={filter === 'all' ? 'Create an envelope' : undefined}
            onAction={filter === 'all' ? create : undefined}
          />
        ) : (
          pairs(shown).map((row, index) => (
            <Animated.View key={row[0]?.id ?? index} entering={enterUp(index)} style={styles.row}>
              {row.map((envelope, column) =>
                envelope ? (
                  <EnvelopeTile
                    key={envelope.id}
                    envelope={envelope}
                    now={now}
                    onPress={() => router.push(`/envelope/${envelope.id}`)}
                  />
                ) : (
                  <View key={`gap-${column}`} style={styles.gap} />
                ),
              )}
            </Animated.View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    grid: {
      marginTop: spacing.xl,
      gap: spacing.md,
    },
    row: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    gap: {
      flex: 1,
    },
    skeleton: {
      flex: 1,
    },
  });
