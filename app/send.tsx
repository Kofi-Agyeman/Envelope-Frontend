import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Keypad } from '@/components/Keypad';
import { MoneySafetyNote } from '@/components/MoneySafetyNote';
import { PresetChips } from '@/components/PresetChips';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Sheet } from '@/components/Sheet';
import { TelcoBadge } from '@/components/TelcoBadge';
import { DetailRow, TopBar } from '@/components/ui';
import { currency } from '@/constants/config';
import { layout, radius, spacing } from '@/constants/layout';
import type { Palette } from '@/constants/theme';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { useAuth } from '@/store/auth';
import { useTheme, useThemedStyles } from '@/store/theme';
import { amountProblem, parseAmount, pressAmountKey, type AmountKey } from '@/utils/amount';
import { formatMoney, maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { activeWallet } from '@/utils/wallet';

/** Adds thousands separators while keeping a half-typed decimal as it is. */
function display(raw: string): string {
  const [whole, decimals] = raw.split('.');
  const grouped = Number(whole || '0').toLocaleString('en-US');
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

/** Choose an amount, check it, then hand over to the creation screen. */
export default function SendScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReducedMotion();
  const params = useLocalSearchParams<{ amount?: string }>();
  const { profile, selectedTelco } = useAuth();
  const [raw, setRaw] = useState(() => {
    const preset = parseAmount(params.amount ?? '');
    return preset > 0 ? String(preset) : '';
  });
  const [reviewing, setReviewing] = useState(false);
  const confirmed = useRef(false);
  const bump = useSharedValue(1);

  const wallet = activeWallet(profile, selectedTelco);
  const amount = parseAmount(raw);
  const problem = amountProblem(amount);
  const amountLabel = formatMoney(amount, { decimals: amount % 1 !== 0 });

  const pop = useCallback(() => {
    if (reduce) return;
    bump.set(
      withSequence(withTiming(1.04, { duration: 60 }), withSpring(1, { damping: 12, stiffness: 300 })),
    );
  }, [bump, reduce]);

  const onKey = useCallback(
    (key: AmountKey) => {
      setRaw((current) => pressAmountKey(current, key));
      pop();
    },
    [pop],
  );

  const onPreset = useCallback(
    (value: number) => {
      setRaw(String(value));
      pop();
    },
    [pop],
  );

  const changeWallet = useCallback(() => {
    haptics.light();
    if (wallet) router.push('/(tabs)/profile');
    else router.push(`/add-number/${selectedTelco ?? 'MTN'}`);
  }, [router, selectedTelco, wallet]);

  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [router]);

  // Navigate only once the sheet is fully gone, so it never slides away on top
  // of the creation screen. Replacing means "back" from there returns home and
  // not to a half-finished amount.
  const handleSheetClosed = useCallback(() => {
    if (!confirmed.current) return;
    confirmed.current = false;
    router.replace({ pathname: '/envelope/created', params: { amount: String(amount) } });
  }, [amount, router]);

  const amountStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.column}>
        <TopBar title="New envelope" onBack={close} backIcon="close" backLabel="Close" />

        <View style={styles.amountArea}>
          <Animated.View
            style={[styles.amountRow, amountStyle]}
            accessible
            accessibilityLabel={`Amount, ${currency.code} ${display(raw)}`}
            accessibilityLiveRegion="polite"
          >
            <Text style={styles.currency}>{currency.code}</Text>
            <Text
              style={[styles.amount, raw === '' && styles.amountEmpty]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {display(raw)}
            </Text>
          </Animated.View>
          <Text style={[styles.hint, raw !== '' && problem !== null && styles.hintProblem]}>
            {raw !== '' && problem ? problem : 'Only paid out when someone claims the link'}
          </Text>
        </View>

        <Pressable
          onPress={changeWallet}
          accessibilityRole="button"
          accessibilityLabel={
            wallet
              ? `Paying from ${wallet.wallet}, ${maskPhone(wallet.phone ?? '')}. Change wallet`
              : 'Link a mobile money number to start sending'
          }
          style={({ pressed }) => [styles.wallet, pressed && styles.walletPressed]}
        >
          {wallet ? (
            <TelcoBadge telco={wallet.telco} size="sm" />
          ) : (
            <Icon name="alert" size={18} color={colors.warning} />
          )}
          <Text style={styles.walletName} numberOfLines={1}>
            {wallet ? `${wallet.wallet} · ${maskPhone(wallet.phone ?? '')}` : 'No wallet linked yet'}
          </Text>
          <Text style={styles.walletAction}>{wallet ? 'Change' : 'Link'}</Text>
        </Pressable>

        <PresetChips value={amount} onSelect={onPreset} />

        <View style={styles.keypad}>
          <Keypad onKey={onKey} onClear={() => setRaw('')} />
        </View>

        {wallet ? (
          <PrimaryButton
            label="Continue"
            disabled={problem !== null}
            onPress={() => {
              confirmed.current = false;
              setReviewing(true);
            }}
            accessibilityHint="Shows a summary before the envelope is created"
          />
        ) : (
          <PrimaryButton label="Link a mobile money number" onPress={changeWallet} />
        )}
      </View>

      <Sheet
        visible={reviewing}
        onClose={() => setReviewing(false)}
        onClosed={handleSheetClosed}
        title="Review envelope"
        subtitle="Check the details before the link is created."
      >
        <Text style={styles.reviewAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(amount)}
        </Text>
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
            onPress={() => {
              confirmed.current = true;
              setReviewing(false);
            }}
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
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: layout.screenPadding,
    },
    column: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxFormWidth,
      alignSelf: 'center',
    },
    amountArea: {
      flex: 1,
      minHeight: 96,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: spacing.sm,
      maxWidth: '100%',
    },
    currency: {
      ...type.headline,
      color: colors.textMuted,
    },
    amount: {
      ...type.heroAmount,
      ...tabularNums,
      color: colors.text,
      flexShrink: 1,
    },
    amountEmpty: {
      color: colors.borderStrong,
    },
    hint: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'center',
    },
    hintProblem: {
      fontFamily: fontFamily.medium,
      color: colors.error,
    },
    wallet: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm + 2,
      minHeight: layout.minTouchTarget,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    walletPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    walletName: {
      ...type.caption,
      flex: 1,
      color: colors.text,
    },
    walletAction: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.accent,
    },
    keypad: {
      marginVertical: spacing.md,
    },
    reviewAmount: {
      ...type.numeric,
      ...tabularNums,
      color: colors.text,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    reviewDetails: {
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.lg,
      overflow: 'hidden',
    },
    reviewDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: spacing.lg,
    },
    reviewActions: {
      marginTop: spacing.lg,
      gap: spacing.xs,
    },
  });
