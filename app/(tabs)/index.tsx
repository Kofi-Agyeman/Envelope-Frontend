import { router } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { enterUp } from '@/components/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmountSlider } from '@/components/AmountSlider';
import { AmountDisplay } from '@/components/AmountDisplay';
import { BalanceCard } from '@/components/BalanceCard';
import { EnvelopeCard } from '@/components/EnvelopeCard';
import { KeyboardSafeScrollView } from '@/components/KeyboardSafeScrollView';
import { PresetChips } from '@/components/PresetChips';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SkeletonCard } from '@/components/Skeleton';
import { HeroShell, MoneySafetyNote } from '@/components/MoneySafetyNote';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { TelcoBadge } from '@/components/TelcoBadge';
import {
  Avatar,
  DetailRow,
  EmptyState,
  IconButton,
  InlineAlert,
  ListGroup,
  SectionHeader,
  screenContent,
} from '@/components/ui';
import { AMOUNT } from '@/constants/config';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { tabularNums, type } from '@/constants/typography';
import { firstName, formatMoney, greetingForHour, maskPhone } from '@/utils/format';
import { activeWallet } from '@/utils/wallet';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import type { Envelope } from '@/types';

const OPEN_STATUSES: Envelope['status'][] = ['waiting', 'claimed', 'processing'];

export default function HomeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { profile, preferences, setPreference, selectedTelco } = useAuth();
  const { balance, envelopes, loadingBalance, loadingEnvelopes, refreshAll } = useData();
  const [amount, setAmount] = useState(100);
  const [reviewing, setReviewing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const confirmed = useRef(false);

  const wallet = activeWallet(profile, selectedTelco);
  const recent = useMemo(() => envelopes.slice(0, 4), [envelopes]);
  const name = profile ? firstName(profile.fullName) : '';

  const summary = useMemo(() => {
    const open = envelopes.filter((e) => OPEN_STATUSES.includes(e.status));
    const completed = envelopes.filter((e) => e.status === 'completed');
    return {
      openCount: open.length,
      openValue: open.reduce((sum, e) => sum + e.amount, 0),
      completedCount: completed.length,
      completedValue: completed.reduce((sum, e) => sum + e.amount, 0),
    };
  }, [envelopes]);

  const amountLabel = formatMoney(amount, { decimals: amount % 1 !== 0 });

  const linkWallet = useCallback(() => {
    router.push(`/add-number/${selectedTelco ?? 'MTN'}`);
  }, [selectedTelco]);

  const openReview = useCallback(() => {
    confirmed.current = false;
    setReviewing(true);
  }, []);

  const confirmCreate = useCallback(() => {
    confirmed.current = true;
    setReviewing(false);
  }, []);

  // Navigate only once the sheet is fully gone, so the review sheet never
  // slides away on top of the creation screen.
  const handleSheetClosed = useCallback(() => {
    if (!confirmed.current) return;
    confirmed.current = false;
    router.push({ pathname: '/envelope/created', params: { amount: String(amount) } });
  }, [amount]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  }, [refreshAll]);

  return (
    <>
      <KeyboardSafeScrollView
        style={styles.screen}
        contentContainerStyle={[
          screenContent,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.textMuted}
          />
        }
      >
        <Animated.View entering={enterUp(0)} style={styles.header}>
          <Avatar
            initials={profile?.initials || 'EN'}
            size={42}
            onPress={() => router.push('/(tabs)/profile')}
          />
          <View style={styles.flex}>
            <Text style={styles.greetingSmall}>{greetingForHour()}</Text>
            <Text style={styles.greeting} numberOfLines={1}>
              {name || 'Welcome back'}
            </Text>
          </View>
          <IconButton
            icon="bell"
            onPress={() => router.push('/(tabs)/activity')}
            accessibilityLabel="Open activity"
          />
        </Animated.View>

        <Animated.View entering={enterUp(1)}>
          <BalanceCard
            balance={balance}
            loading={loadingBalance || loadingEnvelopes}
            hidden={preferences.hideBalance}
            onToggleHidden={() => setPreference('hideBalance', !preferences.hideBalance)}
            wallet={wallet}
            openValue={summary.openValue}
            openCount={summary.openCount}
            deliveredValue={summary.completedValue}
            deliveredCount={summary.completedCount}
            totalCount={envelopes.length}
            onWalletPress={() => router.push('/(tabs)/profile')}
          />
        </Animated.View>

        <Animated.View entering={enterUp(2)} style={styles.composerWrap}>
          <HeroShell>
            <View style={styles.composerHeader}>
              <View style={styles.flex}>
                <Text style={styles.composerTitle}>Send an envelope</Text>
                <Text style={styles.composerSubtitle}>
                  Choose an amount, then share a private claim link.
                </Text>
              </View>
              <View style={styles.composerIcon}>
                <Icon name="send" size={18} color={colors.text} strokeWidth={2} />
              </View>
            </View>

            <View style={styles.composerBody}>
              <AmountDisplay
                value={amount}
                onCommit={setAmount}
                min={AMOUNT.min}
                max={AMOUNT.max}
              />

              <AmountSlider value={amount} onChange={setAmount} />

              <PresetChips value={amount} onSelect={setAmount} />

              {wallet ? null : (
                <InlineAlert
                  tone="warning"
                  title="Link a wallet to start sending"
                  message="Envelopes are paid from a mobile money number on your account."
                  actionLabel="Link a number"
                  onAction={linkWallet}
                />
              )}

              <PrimaryButton
                label={wallet ? `Continue with ${amountLabel}` : 'Link a mobile money number'}
                onPress={wallet ? openReview : linkWallet}
                icon={
                  wallet ? undefined : (
                    <Icon name="plus" size={18} color={colors.onPrimary} strokeWidth={2.2} />
                  )
                }
                accessibilityHint={
                  wallet
                    ? 'Shows a summary before the envelope is created'
                    : 'Opens your profile to link a number'
                }
              />

              <MoneySafetyNote />
            </View>
          </HeroShell>
        </Animated.View>

        <SectionHeader
          title="Recent envelopes"
          actionLabel={envelopes.length > 0 ? 'See all' : undefined}
          onAction={() => router.push('/(tabs)/envelopes')}
          style={styles.sectionHeader}
        />

        {loadingEnvelopes && recent.length === 0 ? (
          <ListGroup>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </ListGroup>
        ) : recent.length === 0 ? (
          <EmptyState
            icon="envelope"
            title="No envelopes yet"
            body="Envelopes you create appear here, with their status updating in real time."
          />
        ) : (
          <ListGroup inset={70} animateIn delay={220}>
            {recent.map((envelope) => (
              <EnvelopeCard
                key={envelope.id}
                envelope={envelope}
                onPress={() => router.push(`/envelope/${envelope.id}`)}
              />
            ))}
          </ListGroup>
        )}
      </KeyboardSafeScrollView>

      <Sheet
        visible={reviewing}
        onClose={() => setReviewing(false)}
        onClosed={handleSheetClosed}
        title="Review envelope"
        subtitle="Check the details before the link is created."
      >
        <View style={styles.reviewAmountWrap}>
          <Text style={styles.reviewAmountLabel}>Amount</Text>
          <Text style={styles.reviewAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(amount)}
          </Text>
        </View>

        <View style={styles.reviewDetails}>
          {wallet ? (
            <DetailRow
              label="Pay from"
              value={`${wallet.wallet} · ${maskPhone(wallet.phone ?? '')}`}
              trailing={<TelcoBadge telco={wallet.telco} size="sm" />}
            />
          ) : null}
          <View style={styles.reviewDivider} />
          <DetailRow label="Recipient" value="Anyone with the link" />
          <View style={styles.reviewDivider} />
          <DetailRow label="If not claimed" value="Link expires, nothing is paid" />
        </View>

        <MoneySafetyNote />

        <View style={styles.reviewActions}>
          <PrimaryButton
            label={`Create ${amountLabel} envelope`}
            onPress={confirmCreate}
            icon={<Icon name="link" size={18} color={colors.onPrimary} strokeWidth={2.1} />}
            accessibilityHint="Creates the envelope and its private link"
          />
          <PrimaryButton
            label="Change amount"
            variant="ghost"
            size="md"
            onPress={() => setReviewing(false)}
          />
        </View>
      </Sheet>
    </>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.xl,
    },
    greetingSmall: {
      ...type.meta,
      color: colors.textMuted,
    },
    greeting: {
      ...type.greeting,
      color: colors.text,
    },
    composerWrap: {
      marginTop: spacing.lg,
    },
    composerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
    },
    composerIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundSecondary,
    },
    composerTitle: {
      ...type.sectionTitle,
      color: colors.text,
    },
    composerSubtitle: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: 2,
    },
    composerBody: {
      padding: spacing.xl,
      paddingTop: spacing.xxl,
      gap: spacing.lg,
    },
    sectionHeader: {
      marginTop: spacing.xxxl,
    },
    reviewAmountWrap: {
      alignItems: 'center',
      paddingVertical: spacing.lg,
      marginBottom: spacing.lg,
      borderRadius: radius.xl,
      backgroundColor: colors.background,
    },
    reviewAmountLabel: {
      ...type.overline,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    reviewAmount: {
      ...type.numeric,
      ...tabularNums,
      color: colors.text,
      marginTop: spacing.xs,
    },
    reviewDetails: {
      borderRadius: radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      marginBottom: spacing.lg,
      overflow: 'hidden',
    },
    reviewDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginHorizontal: spacing.lg,
    },
    reviewActions: {
      marginTop: spacing.lg,
      gap: spacing.xs,
    },
  });
