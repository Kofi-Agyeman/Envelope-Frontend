import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { DigitalEnvelope } from '@/components/DigitalEnvelope';
import { Icon } from '@/components/Icon';
import { MoneySafetyNote } from '@/components/MoneySafetyNote';
import { PulseRing, SuccessBurst, useCountUp } from '@/components/motion';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Badge, InlineAlert } from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { layout, radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { formatMoney } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { linkedPhoneFor } from '@/utils/wallet';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import * as api from '@/services/api';
import { ApiError } from '@/services/http';
import type { Envelope } from '@/types';

type Phase = 'creating' | 'ready' | 'error';

export default function CreateEnvelopeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, profile, selectedTelco } = useAuth();
  const { addEnvelope } = useData();
  const params = useLocalSearchParams<{ amount?: string }>();

  const parsedAmount = Number(params.amount);
  const amount =
    Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 100;

  const [phase, setPhase] = useState<Phase>('creating');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [copied, setCopied] = useState(false);
  const created = useRef<Envelope | null>(null);
  const mounted = useRef(true);

  /**
   * Guards against sending twice for one screen visit.
   *
   * Creating an envelope is not idempotent -- each POST /payments/send moves
   * real money, so a duplicate is a real duplicate charge rather than a
   * cosmetic glitch. This is set before the request and only cleared when the
   * user explicitly taps "Try again", which is the one path that is *meant* to
   * create a second transaction.
   */
  const sent = useRef(false);
  const sending = useRef(false);

  const checkScale = useSharedValue(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  const runCreation = useCallback(async () => {
    // A send is already in flight or already succeeded for this visit.
    if (sending.current || sent.current) return;

    setPhase('creating');
    setError(null);
    created.current = null;
    checkScale.value = 0;

    if (!token) {
      setError('Your session expired. Please sign in again.');
      setPhase('error');
      return;
    }

    const linkedPhone = linkedPhoneFor(profile, selectedTelco);
    if (!selectedTelco || !linkedPhone) {
      setError('Link a mobile money number in your profile before sending an envelope.');
      setPhase('error');
      return;
    }

    // Claim the slot *before* awaiting, so a concurrent trigger (a token
    // refresh remounting this effect, or a fast double tap) cannot slip past.
    sending.current = true;
    sent.current = true;

    try {
      const envelope = await api.createEnvelope({ amount, telco: selectedTelco }, token);
      if (!mounted.current) return;
      created.current = envelope;
      addEnvelope(envelope);

      await withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0.55, { duration: 300 }),
      );

      if (!mounted.current) return;
      haptics.success();
      checkScale.value = withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.back(2)),
      });
      setPhase('ready');
    } catch (e) {
      sending.current = false;
      // The send did not succeed, so allow an explicit retry to try again.
      sent.current = false;
      if (!mounted.current) return;
      haptics.error();
      setError(
        e instanceof ApiError
          ? e.message
          : "We couldn't create your envelope. Your money has not been moved.",
      );
      setPhase('error');
    }
  }, [addEnvelope, amount, checkScale, profile, selectedTelco, token]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void runCreation();
    }, 460);
    return () => clearTimeout(timer);
    // `runCreation` is deliberately not a dependency. It closes over `token`,
    // so listing it would re-arm this effect every time the access token is
    // refreshed -- which fires a second POST /payments/send and creates a
    // duplicate transaction. `attempt` is the only intended trigger, and the
    // `sent` / `sending` refs above are the real guard against duplicate sends.
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRetry = useCallback(() => {
    // Explicit retry is the only thing allowed to spend another request, so the
    // guards are cleared here and nowhere else.
    sending.current = false;
    sent.current = false;
    setAttempt((a) => a + 1);
  }, []);

  const handleCopy = useCallback(async () => {
    const envelope = created.current;
    if (!envelope?.shareUrl) return;
    await Clipboard.setStringAsync(envelope.shareUrl);
    haptics.success();
    setCopied(true);
  }, []);

  const handleShare = useCallback(async () => {
    const envelope = created.current;
    if (!envelope?.shareUrl) return;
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
  }, []);

  const openDetails = useCallback(() => {
    const envelope = created.current;
    if (!envelope) return;
    router.replace(`/envelope/${envelope.id}`);
  }, [router]);

  const envelope = created.current;
  // The figure counts up from zero as the success state appears.
  const shownAmount = useCountUp(phase === 'ready' ? amount : 0, 800);

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + spacing.xxl,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}
    >
      <View style={styles.center}>
        <View style={styles.envelopeStage}>
          {phase === 'creating' ? (
            <>
              <PulseRing size={190} color={colors.textMuted} />
              <PulseRing size={190} color={colors.textMuted} delay={700} />
            </>
          ) : null}
          {phase === 'ready' ? (
            <>
              <PulseRing size={200} color={colors.success} loop={false} />
              <SuccessBurst colors={[colors.primary, colors.success, colors.text, colors.primary]} />
            </>
          ) : null}
          <DigitalEnvelope
            size={168}
            state={phase === 'ready' ? 'completed' : phase === 'error' ? 'failed' : 'creating'}
            sealed={phase === 'ready'}
          />
        </View>

        {phase === 'creating' ? (
          <Animated.View entering={FadeIn.duration(240)} style={styles.copy}>
            <View style={styles.waitRow}>
              <ActivityIndicator size="small" color={colors.textMuted} />
              <Text style={styles.eyebrow}>Please wait</Text>
            </View>
            <Text style={styles.title}>Sealing your envelope</Text>
            <Text style={styles.subtitle}>
              Creating a private link for {formatMoney(amount)}. Don&apos;t close the app.
            </Text>
          </Animated.View>
        ) : null}

        {phase === 'ready' ? (
          <Animated.View entering={FadeIn.duration(300)} style={styles.copy}>
            <Badge label="Envelope created" tone="success" icon="checkCircle" style={styles.centerSelf} />
            <Text style={styles.amount} accessibilityLabel={formatMoney(amount)}>
              {formatMoney(shownAmount)}
            </Text>
            <Text style={styles.subtitle}>
              Send the link to the person you are paying. They choose where the money lands.
            </Text>

            {envelope ? (
              <Animated.View entering={FadeInDown.delay(120).duration(360)} style={styles.linkCard}>
                <View style={styles.linkTextWrap}>
                  <Text style={styles.linkLabel}>Claim link · {envelope.code}</Text>
                  <Text style={styles.linkText} numberOfLines={1}>
                    {envelope.shareUrl.replace(/^https?:\/\//, '')}
                  </Text>
                </View>
                <Pressable
                  onPress={handleCopy}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={copied ? 'Link copied' : 'Copy claim link'}
                  style={({ pressed }) => [
                    styles.copyButton,
                    copied && styles.copyButtonDone,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon
                    name={copied ? 'check' : 'copy'}
                    size={15}
                    color={copied ? colors.success : colors.text}
                  />
                  <Text style={[styles.copyText, copied && { color: colors.success }]}>
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </Pressable>
              </Animated.View>
            ) : null}
          </Animated.View>
        ) : null}

        {phase === 'error' ? (
          <Animated.View entering={FadeIn.duration(260)} style={styles.copy}>
            <Text style={styles.title}>Envelope not created</Text>
            <InlineAlert
              tone="error"
              message={error ?? 'Something went wrong.'}
              style={styles.errorAlert}
            />
            <Text style={styles.subtitle}>No money has left your wallet.</Text>
          </Animated.View>
        ) : null}
      </View>

      {phase === 'ready' ? (
        <Animated.View entering={FadeIn.delay(160).duration(300)} style={styles.actions}>
          <PrimaryButton
            label="Share link"
            onPress={handleShare}
            icon={<Icon name="share" size={18} color={colors.onPrimary} strokeWidth={2.1} />}
            accessibilityHint="Opens the share sheet with the claim link"
          />
          <View style={styles.actionRow}>
            <PrimaryButton
              label="View envelope"
              variant="secondary"
              size="md"
              onPress={openDetails}
              style={styles.flex}
            />
            <PrimaryButton
              label="Done"
              variant="secondary"
              size="md"
              onPress={() => router.replace('/(tabs)')}
              style={styles.flex}
            />
          </View>
        </Animated.View>
      ) : null}

      {phase === 'error' ? (
        <Animated.View entering={FadeIn.duration(260)} style={styles.actions}>
          <PrimaryButton
            label={error?.startsWith('Link a mobile money') ? 'Link a number' : 'Try again'}
            onPress={
              error?.startsWith('Link a mobile money')
                ? () => router.replace(`/add-number/${selectedTelco ?? 'MTN'}`)
                : handleRetry
            }
          />
          <PrimaryButton
            label="Back to home"
            variant="ghost"
            size="md"
            onPress={() => router.replace('/(tabs)')}
          />
        </Animated.View>
      ) : null}

      {phase === 'creating' ? (
        <View style={styles.actions}>
          <MoneySafetyNote />
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: layout.screenPadding,
      maxWidth: 480,
      width: '100%',
      alignSelf: 'center',
    },
    flex: { flex: 1 },
    centerSelf: { alignSelf: 'center' },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    envelopeStage: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xxxl,
      width: 260,
      height: 200,
    },
    waitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    copy: {
      alignItems: 'center',
      gap: spacing.sm,
      width: '100%',
    },
    eyebrow: {
      ...type.overline,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    title: {
      ...type.title,
      color: colors.text,
      textAlign: 'center',
    },
    amount: {
      ...type.numeric,
      ...tabularNums,
      color: colors.text,
      marginTop: spacing.xs,
    },
    subtitle: {
      ...type.callout,
      color: colors.textSecondary,
      textAlign: 'center',
      maxWidth: 320,
    },
    errorAlert: {
      alignSelf: 'stretch',
      marginVertical: spacing.sm,
    },
    linkCard: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: spacing.md,
      marginTop: spacing.lg,
      paddingLeft: spacing.lg,
      paddingRight: spacing.sm,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderStrong,
    },
    linkTextWrap: {
      flex: 1,
      gap: 2,
    },
    linkLabel: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.textMuted,
      letterSpacing: 0.3,
    },
    linkText: {
      ...type.caption,
      color: colors.text,
    },
    copyButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      height: 38,
      paddingHorizontal: spacing.md,
      borderRadius: radius.sm + 2,
      backgroundColor: colors.backgroundSecondary,
    },
    copyButtonDone: {
      backgroundColor: colors.successMuted,
    },
    copyText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    actions: {
      gap: spacing.sm,
    },
    actionRow: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
  });
