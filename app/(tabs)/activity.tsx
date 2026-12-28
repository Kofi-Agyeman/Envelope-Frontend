import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { LinkList, LinkListSkeleton, LinkSummary, isOpen } from '@/components/LinkRow';
import { enterUp } from '@/components/motion';
import {
  EmptyState,
  FilterChips,
  ScreenHeader,
  SectionHeader,
  screenContent,
} from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { layout, spacing } from '@/constants/layout';
import { type } from '@/constants/typography';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import { useThemedStyles, useTheme } from '@/store/theme';
import { dayLabel, formatMoney } from '@/utils/format';
import type { Envelope } from '@/types';

type Filter = 'all' | 'links' | 'received' | 'sent';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'links', label: 'Links' },
  { value: 'received', label: 'Received' },
  { value: 'sent', label: 'Sent' },
];

const RECENT_LIMIT = 10;

export default function ActivityScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { envelopes, loadingEnvelopes, refreshAll } = useData();
  const [filter, setFilter] = useState<Filter>('links');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAll]);

  const open = useCallback(
    (envelope: Envelope) => router.push(`/envelope/${envelope.id}`),
    [router],
  );

  const firstLoad = loadingEnvelopes && envelopes.length === 0;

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
      <ScreenHeader title="Activity" />
      <FilterChips<Filter> options={FILTERS} value={filter} onChange={setFilter} />

      <View key={filter} style={styles.content}>
        {filter === 'received' ? (
          <EmptyState
            bare
            icon="cash"
            title="Nothing received in the app"
            body="Envelopes you claim are paid straight into your mobile money wallet, so they appear in your MoMo statement."
          />
        ) : firstLoad ? (
          <LinkListSkeleton rows={5} />
        ) : filter === 'links' ? (
          <LinksView envelopes={envelopes} onOpen={open} />
        ) : filter === 'sent' ? (
          <SentView envelopes={envelopes} onOpen={open} />
        ) : (
          <AllView envelopes={envelopes} onOpen={open} />
        )}
      </View>
    </ScrollView>
  );
}

type ViewProps = { envelopes: Envelope[]; onOpen: (envelope: Envelope) => void };

/** Totals, then live links, then everything that has already ended. */
function LinksView({ envelopes, onOpen }: ViewProps) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const active = envelopes.filter(isOpen);
  const ended = envelopes.filter((e) => !isOpen(e));

  return (
    <>
      <Animated.View entering={enterUp(0)}>
        <LinkSummary envelopes={envelopes} />
      </Animated.View>

      <View style={styles.section}>
        <SectionHeader title="Active Links" style={styles.sectionHeader} />
        {active.length > 0 ? (
          <LinkList envelopes={active} onOpen={onOpen} delay={80} />
        ) : (
          <Text style={styles.quiet}>No links are waiting to be claimed.</Text>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Recent Claims & Transactions"
          actionLabel={ended.length > RECENT_LIMIT ? 'See all' : undefined}
          onAction={() => router.push('/(tabs)/envelopes')}
          style={styles.sectionHeader}
        />
        {ended.length > 0 ? (
          <LinkList envelopes={ended.slice(0, RECENT_LIMIT)} onOpen={onOpen} delay={160} />
        ) : (
          <Text style={styles.quiet}>Claimed and expired links will show up here.</Text>
        )}
      </View>
    </>
  );
}

/** Only money that actually left the wallet. */
function SentView({ envelopes, onOpen }: ViewProps) {
  const styles = useThemedStyles(createStyles);
  const { preferences } = useAuth();
  const sent = envelopes.filter((e) => e.status === 'completed');
  if (sent.length === 0) {
    return (
      <EmptyState
        bare
        icon="send"
        title="Nothing sent yet"
        body="When someone claims one of your links, the payment appears here."
      />
    );
  }
  const total = sent.reduce((sum, e) => sum + e.amount, 0);
  return (
    <>
      <SectionHeader title="Money sent" style={styles.sectionHeader} />
      <Text style={styles.quiet}>
        {preferences.hideBalance ? 'GH₵ ••••' : formatMoney(total)} across {sent.length}{' '}
        {sent.length === 1 ? 'claimed link' : 'claimed links'}
      </Text>
      <LinkList envelopes={sent} onOpen={onOpen} />
    </>
  );
}

/** Everything, newest first, under the day it was created. */
function AllView({ envelopes, onOpen }: ViewProps) {
  const styles = useThemedStyles(createStyles);
  const groups = useMemo(() => {
    const map = new Map<string, Envelope[]>();
    for (const envelope of envelopes) {
      const key = dayLabel(envelope.createdAt);
      map.set(key, [...(map.get(key) ?? []), envelope]);
    }
    return Array.from(map.entries());
  }, [envelopes]);

  if (groups.length === 0) {
    return (
      <EmptyState
        bare
        icon="activity"
        title="No activity yet"
        body="Links you create, and what happens to them, show up here."
      />
    );
  }
  return groups.map(([day, list], index) => (
    <View key={day} style={index > 0 && styles.section}>
      <SectionHeader title={day} style={styles.sectionHeader} />
      <LinkList envelopes={list} onOpen={onOpen} delay={index * 80} />
    </View>
  ));
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      marginTop: spacing.xxl,
    },
    section: {
      marginTop: spacing.xxl,
    },
    sectionHeader: {
      marginBottom: spacing.xs,
    },
    quiet: {
      ...type.callout,
      color: colors.textMuted,
      paddingVertical: spacing.sm,
    },
  });
