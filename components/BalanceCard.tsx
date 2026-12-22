import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { TelcoBadge } from '@/components/TelcoBadge';
import { useCountUp } from '@/components/motion';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { formatMoney, maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import type { WalletSummary } from '@/utils/wallet';
import type { Balance } from '@/types';

type Props = {
  /** Wallet balance; `null` while the backend does not report one. */
  balance: Balance | null;
  loading?: boolean;
  hidden: boolean;
  onToggleHidden: () => void;
  wallet: WalletSummary | null;
  openValue: number;
  openCount: number;
  deliveredValue: number;
  deliveredCount: number;
  totalCount: number;
  onWalletPress?: () => void;
};

const MASK = 'GH₵ ••••';

/**
 * The flat dark wallet card at the top of Home. It never shows a number the
 * backend did not provide: with no balance endpoint, the headline figure is
 * the money currently promised in open envelopes, which is real data.
 */
export function BalanceCard({
  balance,
  loading = false,
  hidden,
  onToggleHidden,
  wallet,
  openValue,
  openCount,
  deliveredValue,
  deliveredCount,
  totalCount,
  onWalletPress,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const hasBalance = !!balance;
  const money = (value: number) => (hidden ? MASK : formatMoney(value));

  const deliveredMeta = `${deliveredCount} ${deliveredCount === 1 ? 'envelope' : 'envelopes'}`;
  const headlineLabel = hasBalance ? 'Available balance' : 'Awaiting claim';
  const headlineValue = hasBalance ? balance.available : openValue;
  // Figures roll up to their value when they first load or change.
  const shownHeadline = useCountUp(headlineValue, 1000);
  const shownOpen = useCountUp(openValue, 1000);
  const shownDelivered = useCountUp(deliveredValue, 1000);

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Pressable
          onPress={
            onWalletPress
              ? () => {
                  haptics.light();
                  onWalletPress();
                }
              : undefined
          }
          disabled={!onWalletPress}
          accessibilityRole={onWalletPress ? 'button' : undefined}
          accessibilityLabel={
            wallet
              ? `Paying from ${wallet.wallet}, ${maskPhone(wallet.phone ?? '')}`
              : 'No wallet linked. Link a mobile money number.'
          }
          style={({ pressed }) => [styles.walletChip, pressed && { opacity: 0.7 }]}
        >
          {wallet ? (
            <>
              <TelcoBadge telco={wallet.telco} size="sm" />
              <Text style={styles.walletName}>{wallet.wallet}</Text>
              <Text style={styles.walletNumber}>{maskPhone(wallet.phone ?? '')}</Text>
            </>
          ) : (
            <>
              <View style={styles.noWalletIcon}>
                <Icon name="plus" size={14} color={colors.onInk} strokeWidth={2.4} />
              </View>
              <Text style={styles.walletName}>Link a wallet</Text>
            </>
          )}
          {onWalletPress ? (
            <Icon name="chevronForward" size={14} color={colors.onInkMuted} strokeWidth={2.2} />
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => {
            haptics.light();
            onToggleHidden();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show amounts' : 'Hide amounts'}
          style={({ pressed }) => [styles.eyeButton, pressed && { opacity: 0.7 }]}
        >
          <Icon name={hidden ? 'eyeOff' : 'eye'} size={16} color={colors.onInkMuted} />
        </Pressable>
      </View>

      <Text style={styles.label}>{headlineLabel}</Text>
      {loading && !hasBalance && openValue === 0 ? (
        <View style={styles.skeletonValue} />
      ) : (
        <Text
          style={styles.value}
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={hidden ? `${headlineLabel} hidden` : money(headlineValue)}
        >
          {money(shownHeadline)}
        </Text>
      )}
      {!hasBalance ? (
        <Text style={styles.caption}>
          {openCount === 0
            ? 'No envelopes waiting to be claimed'
            : `Across ${openCount} open ${openCount === 1 ? 'envelope' : 'envelopes'} · still in your wallet`}
        </Text>
      ) : null}

      <View style={styles.footer}>
        {hasBalance ? (
          <Stat label="Awaiting claim" value={money(shownOpen)} meta={`${openCount} open`} />
        ) : (
          <Stat label="Delivered" value={money(shownDelivered)} meta={deliveredMeta} />
        )}
        <View style={styles.footerDivider} />
        {hasBalance ? (
          <Stat label="Delivered" value={money(shownDelivered)} meta={deliveredMeta} />
        ) : (
          <Stat label="Envelopes sent" value={String(totalCount)} meta="all time" />
        )}
      </View>
    </View>
  );
}

function Stat({ label, value, meta }: { label: string; value: string; meta: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}, ${value}, ${meta}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      borderRadius: radius.xxl,
      padding: spacing.xl,
      backgroundColor: colors.ink,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.inkLine,
      overflow: 'hidden',
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.xl,
    },
    walletChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingLeft: 4,
      paddingRight: spacing.sm,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(255,255,255,0.07)',
      flexShrink: 1,
    },
    noWalletIcon: {
      width: 26,
      height: 26,
      borderRadius: 7,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
    },
    walletName: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.onInk,
    },
    walletNumber: {
      ...type.caption,
      color: colors.onInkMuted,
      letterSpacing: 0.4,
    },
    eyeButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.07)',
    },
    label: {
      ...type.balanceLabel,
      color: colors.onInkMuted,
    },
    value: {
      ...type.balanceValue,
      ...tabularNums,
      color: colors.onInk,
      marginTop: 2,
    },
    caption: {
      ...type.meta,
      color: colors.onInkMuted,
      marginTop: spacing.xs,
    },
    skeletonValue: {
      height: 34,
      width: '55%',
      borderRadius: radius.sm,
      marginVertical: 3,
      backgroundColor: 'rgba(255,255,255,0.1)',
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: spacing.xl,
      paddingTop: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: colors.inkLine,
    },
    footerDivider: {
      width: 1,
      alignSelf: 'stretch',
      backgroundColor: colors.inkLine,
      marginHorizontal: spacing.lg,
    },
    stat: {
      flex: 1,
      gap: 2,
    },
    statLabel: {
      ...type.meta,
      color: colors.onInkMuted,
    },
    statValue: {
      ...type.cardTitle,
      ...tabularNums,
      fontFamily: fontFamily.bold,
      color: colors.onInk,
    },
  });

export default BalanceCard;
