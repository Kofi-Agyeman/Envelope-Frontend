import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { useCountUp } from '@/components/motion';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { formatMoney } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import type { Balance } from '@/types';

type Props = {
  /** Wallet balance; `null` while the backend does not report one. */
  balance: Balance | null;
  loading?: boolean;
  hidden: boolean;
  onToggleHidden: () => void;
  openValue: number;
  openCount: number;
  onSend: () => void;
};

const MASK = 'GH₵ ••••';

/**
 * The flat brand card at the top of Home. It never shows a number the backend
 * did not provide: with no balance endpoint, the headline figure is the money
 * currently promised in open envelopes, which is real data.
 */
export function BalanceCard({
  balance,
  loading = false,
  hidden,
  onToggleHidden,
  openValue,
  openCount,
  onSend,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const label = balance ? 'Available balance' : 'Waiting to be claimed';
  const value = balance ? balance.available : openValue;
  // The figure rolls up to its value when it first loads or changes.
  const shown = useCountUp(value, 1000);
  const links = `${openCount} active ${openCount === 1 ? 'link' : 'links'}`;
  const caption =
    openCount === 0
      ? 'No links are out right now'
      : balance
        ? `${hidden ? MASK : formatMoney(openValue)} waiting in ${links}`
        : `${links} · still in your wallet`;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          onPress={() => {
            haptics.light();
            onToggleHidden();
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show amounts' : 'Hide amounts'}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Icon name={hidden ? 'eyeOff' : 'eye'} size={18} color={colors.onInkMuted} />
        </Pressable>
      </View>

      {loading && !balance && openValue === 0 ? (
        <View style={styles.skeletonValue} />
      ) : (
        <Text
          style={styles.value}
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={hidden ? `${label} hidden` : formatMoney(value)}
        >
          {hidden ? MASK : formatMoney(shown)}
        </Text>
      )}
      <Text style={styles.caption}>{caption}</Text>

      <Pressable
        onPress={() => {
          haptics.medium();
          onSend();
        }}
        accessibilityRole="button"
        accessibilityLabel="Send an envelope"
        style={({ pressed }) => [styles.send, pressed && styles.sendPressed]}
      >
        <Icon name="link" size={17} color={colors.ink} strokeWidth={2.1} />
        <Text style={styles.sendText}>Send an envelope</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      borderRadius: radius.xxl,
      padding: spacing.xl,
      backgroundColor: colors.ink,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pressed: {
      opacity: 0.6,
    },
    label: {
      ...type.balanceLabel,
      color: colors.onInkMuted,
    },
    value: {
      ...type.balanceValue,
      ...tabularNums,
      color: colors.onInk,
      marginTop: spacing.xs,
    },
    caption: {
      ...type.meta,
      color: colors.onInkMuted,
      marginTop: 2,
    },
    skeletonValue: {
      height: 28,
      width: '50%',
      borderRadius: radius.sm,
      marginTop: spacing.xs + 3,
      marginBottom: 3,
      backgroundColor: colors.inkControl,
    },
    send: {
      height: 46,
      marginTop: spacing.xl,
      borderRadius: radius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.onInk,
    },
    sendPressed: {
      backgroundColor: '#ECEBFC',
    },
    sendText: {
      ...type.button,
      fontSize: 14,
      fontFamily: fontFamily.semibold,
      color: colors.ink,
    },
  });

export default BalanceCard;
