import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon, type IconName } from '@/components/Icon';
import { StatusBadge } from '@/components/StatusBadge';
import { layout, radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useAuth } from '@/store/auth';
import { useTheme, useThemedStyles } from '@/store/theme';
import { expiresInLabel, formatDate, formatMoney } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { shareEnvelope } from '@/utils/share';
import type { Envelope } from '@/types';

const FLAP_HEIGHT = 46;
const SEAL = 30;

const SEAL_ICON: Record<Envelope['status'], IconName> = {
  waiting: 'link',
  claimed: 'clock',
  processing: 'clock',
  completed: 'check',
  expired: 'close',
  failed: 'close',
};

/**
 * One envelope drawn as an envelope: the top of the card is the flap, sealed
 * with an icon for its state. Live envelopes are tinted, finished ones grey.
 */
export function EnvelopeTile({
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
  const { status } = envelope;
  const live = status === 'waiting' || status === 'claimed' || status === 'processing';
  const amount = preferences.hideBalance ? 'GH₵ ••••' : formatMoney(envelope.amount);
  const note = status === 'waiting' ? expiresInLabel(envelope.expiresAt, now) : formatDate(envelope.createdAt);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => {
          haptics.light();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={`Envelope ${envelope.code}, ${amount}, ${note}`}
        accessibilityHint="Opens envelope details"
        style={({ pressed }) => pressed && styles.cardPressed}
      >
        <View style={styles.top}>
          <Svg width="100%" height={FLAP_HEIGHT} viewBox="0 0 100 46" preserveAspectRatio="none">
            <Path
              d="M0 0H100L54 42Q50 45.5 46 42Z"
              fill={live ? colors.primaryMuted : colors.backgroundSecondary}
            />
          </Svg>
          <View style={[styles.seal, live && styles.sealLive]}>
            <Icon
              name={SEAL_ICON[status]}
              size={14}
              color={live ? colors.onPrimary : colors.textSecondary}
              strokeWidth={2.3}
            />
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {amount}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {envelope.code} · {note}
          </Text>
          <View style={styles.footer}>
            <StatusBadge status={status} size="sm" />
          </View>
        </View>
      </Pressable>
      {status === 'waiting' && envelope.shareUrl ? (
        <Pressable
          onPress={() => {
            haptics.light();
            void shareEnvelope(envelope);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Share envelope ${envelope.code}`}
          style={({ pressed }) => [styles.share, pressed && styles.sharePressed]}
        >
          <Icon name="share" size={17} color={colors.accent} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      flex: 1,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    cardPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    top: {
      height: FLAP_HEIGHT + SEAL / 2 - 4,
      alignItems: 'center',
    },
    seal: {
      position: 'absolute',
      top: FLAP_HEIGHT - SEAL / 2 - 6,
      width: SEAL,
      height: SEAL,
      borderRadius: SEAL / 2,
      borderWidth: 2,
      borderColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.border,
    },
    sealLive: {
      backgroundColor: colors.primary,
    },
    body: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.md,
      gap: 2,
    },
    amount: {
      ...type.headline,
      ...tabularNums,
      fontSize: 16,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    meta: {
      ...type.meta,
      fontSize: 11.5,
      color: colors.textMuted,
    },
    footer: {
      minHeight: 24,
      marginTop: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
    },
    share: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: layout.minTouchTarget,
      height: layout.minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sharePressed: {
      opacity: 0.5,
    },
  });
