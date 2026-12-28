import { router } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalanceCard } from '@/components/BalanceCard';
import { Icon, type IconName } from '@/components/Icon';
import { LinkList, LinkListSkeleton, isOpen } from '@/components/LinkRow';
import { PresetChips } from '@/components/PresetChips';
import { TelcoBadge } from '@/components/TelcoBadge';
import { enterUp } from '@/components/motion';
import { Avatar, Card, SectionHeader, screenContent } from '@/components/ui';
import { layout, spacing } from '@/constants/layout';
import type { Palette } from '@/constants/theme';
import { fontFamily, type } from '@/constants/typography';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import { useThemedStyles, useTheme } from '@/store/theme';
import { firstName, greetingForHour, maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { activeWallet } from '@/utils/wallet';
import type { Envelope } from '@/types';

const LIST_LIMIT = 4;

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'cash', title: 'Pick an amount', body: 'It stays in your wallet for now.' },
  { icon: 'share', title: 'Share the link', body: 'Send it in any chat you already use.' },
  { icon: 'checkCircle', title: 'They claim it', body: 'They choose the wallet it lands in.' },
];

const openEnvelope = (envelope: Envelope) => router.push(`/envelope/${envelope.id}`);

export default function HomeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { profile, preferences, setPreference, selectedTelco } = useAuth();
  const { balance, envelopes, loadingBalance, loadingEnvelopes, refreshAll } = useData();
  const [refreshing, setRefreshing] = useState(false);

  const wallet = activeWallet(profile, selectedTelco);
  const name = profile ? firstName(profile.fullName) : '';
  const active = envelopes.filter(isOpen);
  const ended = envelopes.filter((e) => !isOpen(e));
  // Live links come first; finished ones only fill the space that is left.
  const recent = ended.slice(0, Math.max(0, LIST_LIMIT - active.length));
  const firstLoad = loadingEnvelopes && envelopes.length === 0;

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
      <Animated.View entering={enterUp(0)} style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.greeting}>{greetingForHour()}</Text>
          <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
            {name || 'Welcome back'}
          </Text>
        </View>
        <Avatar
          initials={profile?.initials || 'EN'}
          size={38}
          onPress={() => router.push('/(tabs)/profile')}
        />
      </Animated.View>

      <Animated.View entering={enterUp(1)}>
        <BalanceCard
          balance={balance}
          loading={loadingBalance || loadingEnvelopes}
          hidden={preferences.hideBalance}
          onToggleHidden={() => setPreference('hideBalance', !preferences.hideBalance)}
          openValue={active.reduce((sum, e) => sum + e.amount, 0)}
          openCount={active.length}
          onSend={() => router.push('/send')}
        />
      </Animated.View>

      <Animated.View entering={enterUp(2)}>
        <Pressable
          onPress={() => {
            haptics.light();
            router.push(wallet ? '/(tabs)/profile' : `/add-number/${selectedTelco ?? 'MTN'}`);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            wallet
              ? `Paying from ${wallet.wallet}, ${maskPhone(wallet.phone ?? '')}`
              : 'No wallet linked. Link a mobile money number.'
          }
          style={({ pressed }) => [styles.wallet, pressed && styles.pressed]}
        >
          {wallet ? (
            <TelcoBadge telco={wallet.telco} size="sm" />
          ) : (
            <Icon name="wallet" size={20} color={colors.warning} />
          )}
          <Text style={styles.walletText} numberOfLines={1}>
            {wallet ? (
              <>
                Paying from <Text style={styles.walletStrong}>{wallet.wallet}</Text>{' '}
                {maskPhone(wallet.phone ?? '')}
              </>
            ) : (
              'Link a mobile money number to start sending'
            )}
          </Text>
          <Icon name="chevronForward" size={15} color={colors.textMuted} />
        </Pressable>
      </Animated.View>

      <Animated.View entering={enterUp(3)} style={styles.section}>
        <SectionHeader title="Quick send" />
        <PresetChips
          value={null}
          onSelect={(amount) =>
            router.push({ pathname: '/send', params: { amount: String(amount) } })
          }
        />
      </Animated.View>

      {firstLoad ? (
        <View style={styles.section}>
          <SectionHeader title="Active Links" style={styles.listHeader} />
          <LinkListSkeleton />
        </View>
      ) : envelopes.length === 0 ? (
        <Animated.View entering={enterUp(4)} style={styles.section}>
          <SectionHeader title="How it works" />
          <Card style={styles.steps}>
            {STEPS.map((step, index) => (
              <View key={step.title} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepBody}>{step.body}</Text>
                </View>
                <Icon name={step.icon} size={18} color={colors.textMuted} strokeWidth={1.8} />
              </View>
            ))}
          </Card>
        </Animated.View>
      ) : (
        <>
          {active.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Active Links"
                actionLabel="See all"
                onAction={() => router.push('/(tabs)/envelopes')}
                style={styles.listHeader}
              />
              <LinkList envelopes={active.slice(0, LIST_LIMIT)} onOpen={openEnvelope} delay={180} />
            </View>
          ) : null}
          {recent.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Recent"
                actionLabel="Activity"
                onAction={() => router.push('/(tabs)/activity')}
                style={styles.listHeader}
              />
              <LinkList envelopes={recent} onOpen={openEnvelope} delay={260} />
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: { flex: 1 },
    pressed: { opacity: 0.6 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.xl,
    },
    greeting: {
      ...type.caption,
      color: colors.textMuted,
    },
    name: {
      ...type.title,
      color: colors.text,
    },
    wallet: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm + 2,
      minHeight: layout.minTouchTarget,
      marginTop: spacing.sm,
      paddingHorizontal: spacing.xs,
    },
    walletText: {
      ...type.caption,
      flex: 1,
      color: colors.textSecondary,
    },
    walletStrong: {
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    section: {
      marginTop: spacing.xxl,
    },
    listHeader: {
      marginBottom: spacing.xs,
    },
    steps: {
      gap: spacing.lg,
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    stepNumber: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primaryMuted,
    },
    stepNumberText: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.accent,
    },
    stepTitle: {
      ...type.cardTitle,
      color: colors.text,
    },
    stepBody: {
      ...type.meta,
      color: colors.textMuted,
    },
  });
