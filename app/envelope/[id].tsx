import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { DigitalEnvelope } from '@/components/DigitalEnvelope';
import { PrimaryButton } from '@/components/PrimaryButton';
import { StatusBadge, statusDescription } from '@/components/StatusBadge';
import { Icon } from '@/components/Icon';
import {
  Card,
  DetailRow,
  Divider,
  EmptyState,
  GroupLabel,
  InlineAlert,
  TopBar,
  screenContent,
} from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { TELCO_LABELS } from '@/constants/theme';
import { TelcoBadge } from '@/components/TelcoBadge';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import {
  countdownLabel,
  formatDateLong,
  formatMoney,
  formatTime,
  isExpired,
} from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { useData, useEnvelope } from '@/store/data';
import type { Envelope, EnvelopeStatus } from '@/types';

type Stage = {
  key: string;
  label: string;
};

const STAGES: Stage[] = [
  { key: 'created', label: 'Envelope created' },
  { key: 'waiting', label: 'Waiting for recipient' },
  { key: 'claimed', label: 'Recipient identified' },
  { key: 'processing', label: 'Payment processing' },
  { key: 'completed', label: 'Completed' },
];

const ORDER: Record<EnvelopeStatus, number> = {
  waiting: 1,
  claimed: 2,
  processing: 3,
  completed: 4,
  expired: 1,
  failed: 2,
};

function visualState(status: EnvelopeStatus) {
  switch (status) {
    case 'completed':
      return 'completed' as const;
    case 'processing':
      return 'processing' as const;
    case 'claimed':
      return 'claimed' as const;
    case 'failed':
      return 'failed' as const;
    case 'expired':
      return 'expired' as const;
    default:
      return 'waiting' as const;
  }
}

/**
 * `expiry_at` from the envelope history is the only clock that matters. The
 * stored status can lag behind it -- an envelope still recorded as unclaimed
 * after its expiry is dead to the recipient -- so expiry is applied on top of
 * whatever the server reported rather than trusted to it alone.
 */
function effectiveStatus(envelope: Envelope, now: number): EnvelopeStatus {
  if (isExpired(envelope.expiresAt, now)) {
    if (envelope.status === 'waiting' || envelope.status === 'claimed') {
      return 'expired';
    }
  }
  return envelope.status;
}

/**
 * Re-renders on a timer so the countdown and the expiry gate stay honest while
 * the screen is open. Half a minute is frequent enough that a link never stays
 * copyable for long past its deadline.
 */
function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

const stamp = (iso: string | null | undefined) => `${formatDateLong(iso)} · ${formatTime(iso)}`;

export default function EnvelopeDetailScreen() {
  const { colors, statusColors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id ?? '';
  const envelope = useEnvelope(id);
  const { refreshEnvelopes } = useData();
  const now = useNow();
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const status: EnvelopeStatus = envelope ? effectiveStatus(envelope, now) : 'waiting';
  const expired = status === 'expired' || (!!envelope && isExpired(envelope.expiresAt, now));
  // A dead link must not be handed out again, so copy and share are withheld
  // once the server's expiry has passed -- and for envelopes that are no longer
  // waiting to be claimed, since sharing those achieves nothing.
  const canCopyLink =
    !!envelope &&
    status === 'waiting' &&
    !expired &&
    !!envelope.shareUrl;

  // `/payments/send` carries no expiry, so a brand-new envelope can arrive
  // without one. Re-read the history once to pick up the server's `expiry_at`.
  // The ref keeps this to one attempt per envelope: a successful refresh
  // returns fresh objects every time, so a plain dependency check would refetch
  // forever if the backend never publishes one.
  const expirySyncFor = useRef<string | null>(null);
  useEffect(() => {
    if (!envelope || envelope.expiresAt) return;
    if (expirySyncFor.current === envelope.id) return;
    expirySyncFor.current = envelope.id;
    void refreshEnvelopes();
  }, [envelope, refreshEnvelopes]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!codeCopied) return;
    const timer = setTimeout(() => setCodeCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [codeCopied]);

  useEffect(() => {
    if (expired) setCopied(false);
  }, [expired]);

  const handleCopy = useCallback(async () => {
    if (!envelope || !canCopyLink) return;
    await Clipboard.setStringAsync(envelope.shareUrl);
    haptics.success();
    setCopied(true);
  }, [canCopyLink, envelope]);

  const handleCopyCode = useCallback(async () => {
    if (!envelope) return;
    await Clipboard.setStringAsync(envelope.code);
    haptics.light();
    setCodeCopied(true);
  }, [envelope]);

  const handleShare = useCallback(async () => {
    if (!envelope || !canCopyLink) return;
    haptics.medium();
    const message = `I've sent you an Envelope worth ${formatMoney(envelope.amount)}. Open this link to claim it:\n\n${envelope.shareUrl}`;
    try {
      await Share.share(
        Platform.OS === 'ios' ? { message, url: envelope.shareUrl } : { message },
        { dialogTitle: 'Share envelope' },
      );
    } catch {
      // User dismissed the share sheet.
    }
  }, [canCopyLink, envelope]);

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(tabs)/envelopes');

  if (!envelope) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.sm }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={screenContent}>
          <TopBar title="Envelope" onBack={goBack} />
          <View style={styles.notFound}>
            <EmptyState
              icon="envelope"
              title="Envelope not found"
              body="It may still be syncing, or the link is no longer valid. Pull to refresh your envelopes and try again."
              actionLabel="Back to envelopes"
              actionIcon="chevronBack"
              onAction={() => router.replace('/(tabs)/envelopes')}
            />
          </View>
        </View>
      </View>
    );
  }

  const currentStage = ORDER[status];
  const showCountdown = (status === 'waiting' || status === 'claimed') && !expired;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={[
          screenContent,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.huge },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <TopBar title={`Envelope ${envelope.code}`} onBack={goBack} />

        <Animated.View entering={FadeIn.duration(320)}>
          <Card style={styles.hero}>
            <DigitalEnvelope
              size={132}
              state={visualState(status)}
              sealed={status !== 'expired' && status !== 'failed'}
            />
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(envelope.amount)}
            </Text>
            <View style={styles.badgeRow}>
              <StatusBadge status={status} />
              {showCountdown ? (
                <View style={styles.countdownPill}>
                  <Icon name="clock" size={12} color={colors.textSecondary} />
                  <Text style={styles.countdownText}>
                    {countdownLabel(envelope.expiresAt, now)}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.statusText}>{statusDescription[status]}</Text>
          </Card>
        </Animated.View>

        {canCopyLink ? (
          <Animated.View entering={FadeIn.delay(80).duration(360)} style={styles.section}>
            <GroupLabel>Claim link</GroupLabel>
            <Card>
              <Pressable
                onPress={handleCopy}
                accessibilityRole="button"
                accessibilityLabel={copied ? 'Link copied' : 'Copy claim link'}
                style={({ pressed }) => [styles.linkField, pressed && styles.linkFieldPressed]}
              >
                <Icon name="link" size={16} color={colors.textMuted} />
                <Text style={styles.linkText} numberOfLines={1}>
                  {envelope.shareUrl.replace(/^https?:\/\//, '')}
                </Text>
              </Pressable>

              <View style={styles.linkActions}>
                <PrimaryButton
                  label={copied ? 'Copied' : 'Copy link'}
                  variant="secondary"
                  size="md"
                  onPress={handleCopy}
                  icon={
                    <Icon
                      name={copied ? 'check' : 'copy'}
                      size={16}
                      color={copied ? colors.success : colors.text}
                    />
                  }
                  style={styles.flex}
                />
                <PrimaryButton
                  label="Share"
                  size="md"
                  onPress={handleShare}
                  icon={<Icon name="share" size={16} color={colors.onPrimary} strokeWidth={2.1} />}
                  style={styles.flex}
                />
              </View>

              <View style={styles.linkNote}>
                <Icon name="lock" size={14} color={colors.textMuted} />
                <Text style={styles.linkHint}>
                  Anyone with this link can claim the envelope. Share it only with the person
                  you are paying.
                </Text>
              </View>
              <Text style={styles.linkExpiry}>
                {envelope.expiresAt
                  ? `Link stops working ${stamp(envelope.expiresAt)}`
                  : 'Confirming the expiry time for this link…'}
              </Text>
            </Card>
          </Animated.View>
        ) : null}

        {expired ? (
          <Animated.View entering={FadeIn.delay(80).duration(360)} style={styles.section}>
            <InlineAlert
              tone="info"
              title="Link no longer available"
              message={
                envelope.expiresAt
                  ? `This link expired on ${formatDateLong(envelope.expiresAt)} at ${formatTime(envelope.expiresAt)}, so it can no longer be copied or shared. Nobody claimed it, and the money never left your wallet.`
                  : 'This link has expired, so it can no longer be copied or shared. Nobody claimed it, and the money never left your wallet.'
              }
            />
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeIn.delay(140).duration(360)} style={styles.section}>
          <GroupLabel>Progress</GroupLabel>
          <Card style={styles.timelineCard}>
            {STAGES.map((stage, index) => {
              const stageIndex = index;
              const done = stageIndex < currentStage;
              const active = stageIndex === currentStage;
              const failed = status === 'failed' && stageIndex === currentStage;
              const expiredHere = status === 'expired' && stageIndex === currentStage;
              const terminalBlocked =
                (status === 'expired' || status === 'failed') &&
                stageIndex > currentStage;
              const completedFinal = active && status === 'completed';

              const dotColor = failed
                ? colors.error
                : expiredHere
                  ? colors.textMuted
                  : done || completedFinal
                    ? colors.success
                    : active
                      ? statusColors[status].fg
                      : colors.borderStrong;

              const labelColor = terminalBlocked
                ? colors.textMuted
                : done || active || failed || expiredHere
                  ? colors.text
                  : colors.textMuted;

              const filled = done || active || failed || expiredHere;
              const isLast = index === STAGES.length - 1;

              return (
                <View key={stage.key} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        { borderColor: dotColor },
                        filled && { backgroundColor: dotColor },
                      ]}
                    >
                      {done || completedFinal ? (
                        <Icon name="check" size={11} color="#FFFFFF" strokeWidth={3} />
                      ) : failed ? (
                        <Icon name="close" size={10} color="#FFFFFF" strokeWidth={3} />
                      ) : active && !expiredHere ? (
                        <View style={styles.timelineDotCore} />
                      ) : null}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.timelineLine,
                          stageIndex < currentStage && styles.timelineLineDone,
                        ]}
                      />
                    ) : null}
                  </View>

                  <View style={[styles.timelineCopy, isLast && styles.timelineCopyLast]}>
                    <Text
                      style={[
                        styles.timelineLabel,
                        { color: labelColor },
                        active && styles.timelineLabelActive,
                      ]}
                    >
                      {stage.label}
                    </Text>
                    {active && !failed && !expiredHere ? (
                      <Text style={styles.timelineMeta}>
                        {completedFinal && envelope.completedAt
                          ? stamp(envelope.completedAt)
                          : completedFinal
                            ? 'Paid out'
                            : 'In progress'}
                      </Text>
                    ) : null}
                    {done ? (
                      <Text style={styles.timelineMeta}>
                        {stageIndex === 0
                          ? stamp(envelope.createdAt)
                          : stage.key === 'claimed' && envelope.claimedAt
                            ? formatTime(envelope.claimedAt)
                            : 'Done'}
                      </Text>
                    ) : null}
                    {failed ? (
                      <Text style={[styles.timelineMeta, { color: colors.error }]}>
                        The payment could not be completed. No money was moved.
                      </Text>
                    ) : null}
                    {expiredHere ? (
                      <Text style={styles.timelineMeta}>
                        {envelope.expiresAt
                          ? `Unclaimed before expiry on ${formatDateLong(envelope.expiresAt)} at ${formatTime(envelope.expiresAt)}. No money was moved.`
                          : 'Unclaimed before expiry. No money was moved.'}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Card>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(200).duration(360)} style={styles.section}>
          <GroupLabel>Details</GroupLabel>
          <Card padded={false}>
            <DetailRow label="Amount" value={formatMoney(envelope.amount)} emphasis />
            <Divider inset={spacing.lg} />
            <DetailRow
              label="Envelope code"
              value={envelope.code}
              trailing={
                <Pressable
                  onPress={handleCopyCode}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={codeCopied ? 'Code copied' : 'Copy envelope code'}
                >
                  <Icon
                    name={codeCopied ? 'check' : 'copy'}
                    size={15}
                    color={codeCopied ? colors.success : colors.textMuted}
                  />
                </Pressable>
              }
            />
            {envelope.telco ? (
              <>
                <Divider inset={spacing.lg} />
                <DetailRow
                  label="Paid from"
                  value={TELCO_LABELS[envelope.telco].name}
                  trailing={<TelcoBadge telco={envelope.telco} size="sm" />}
                />
              </>
            ) : null}
            <Divider inset={spacing.lg} />
            <DetailRow label="Created" value={stamp(envelope.createdAt)} />
            <Divider inset={spacing.lg} />
            <DetailRow
              label={expired ? 'Expired' : 'Expires'}
              value={envelope.expiresAt ? stamp(envelope.expiresAt) : 'Not published yet'}
            />
            {envelope.recipientName || envelope.recipientPhone ? (
              <>
                <Divider inset={spacing.lg} />
                <DetailRow
                  label="Recipient"
                  value={
                    envelope.recipientName ??
                    (envelope.recipientPhone
                      ? envelope.recipientPhone.replace(/^(\+?\d{3})\d+/, '$1 ••••')
                      : '—')
                  }
                />
              </>
            ) : null}
          </Card>
        </Animated.View>
      </ScrollView>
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
    notFound: {
      marginTop: spacing.xl,
    },
    hero: {
      alignItems: 'center',
      paddingTop: spacing.xxxl,
      paddingBottom: spacing.xxl,
    },
    amount: {
      ...type.numeric,
      ...tabularNums,
      color: colors.text,
      marginTop: spacing.lg,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    countdownPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 5,
      borderRadius: radius.pill,
      backgroundColor: colors.backgroundSecondary,
    },
    countdownText: {
      ...type.meta,
      ...tabularNums,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    statusText: {
      ...type.callout,
      color: colors.textSecondary,
      marginTop: spacing.sm,
    },
    section: {
      marginTop: spacing.xxl,
    },
    linkField: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.backgroundSecondary,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      height: 48,
    },
    linkFieldPressed: {
      opacity: 0.75,
    },
    linkText: {
      flex: 1,
      ...type.caption,
      color: colors.text,
    },
    linkActions: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    linkNote: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      marginTop: spacing.lg,
    },
    linkHint: {
      ...type.meta,
      color: colors.textMuted,
      flex: 1,
    },
    linkExpiry: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
      marginTop: spacing.sm,
      marginLeft: 22,
    },
    timelineCard: {
      paddingVertical: spacing.xl,
      paddingHorizontal: spacing.lg,
    },
    timelineRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    timelineRail: {
      alignItems: 'center',
      width: 22,
    },
    timelineDot: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timelineDotCore: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.onPrimary,
    },
    timelineLine: {
      flex: 1,
      width: 2,
      minHeight: 18,
      backgroundColor: colors.border,
      marginVertical: 3,
    },
    timelineLineDone: {
      backgroundColor: colors.success,
    },
    timelineCopy: {
      flex: 1,
      paddingBottom: spacing.lg,
      paddingTop: 2,
    },
    timelineCopyLast: {
      paddingBottom: 0,
    },
    timelineLabel: {
      ...type.bodyMedium,
      fontSize: 14,
      lineHeight: 18,
    },
    timelineLabelActive: {
      fontFamily: fontFamily.semibold,
    },
    timelineMeta: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: 2,
    },
  });
