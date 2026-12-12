import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { Icon } from '@/components/Icon';
import { Skeleton } from '@/components/Skeleton';
import { TelcoBadge } from '@/components/TelcoBadge';
import {
  Avatar,
  Badge,
  Card,
  DetailRow,
  Divider,
  EmptyState,
  GroupFooter,
  GroupLabel,
  IconButton,
  InlineAlert,
  TopBar,
  screenContent,
} from '@/components/ui';
import type { Palette } from '@/constants/theme';
import { TELCO_LABELS } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { formatDateLong, formatTime, maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';
import * as api from '@/services/api';
import { ApiError } from '@/services/http';
import type { Account } from '@/types';

type LoadState = {
  account: Account | null;
  loading: boolean;
  error: string | null;
  /** When the record on screen was actually fetched. */
  syncedAt: number | null;
};

/**
 * Everything `GET /api/users/me` returns, rendered as-is.
 *
 * The endpoint is authenticated, so the call carries the session's JWT as a
 * bearer token. `request` refreshes and replays once on a 401; a refresh that
 * also fails ends the session through the auth store, which unmounts this
 * screen. The record is read live on every visit rather than from the cached
 * profile in the auth store, so what is shown is what the backend says now.
 */
export default function AccountScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, selectedTelco } = useAuth();
  const [idCopied, setIdCopied] = useState(false);

  const [state, setState] = useState<LoadState>({
    account: null,
    loading: true,
    error: null,
    syncedAt: null,
  });
  const mounted = useRef(true);

  // Read through a ref so a background token refresh cannot re-trigger the
  // fetch: the account on screen is already correct.
  const tokenRef = useRef<string | null>(token);
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!idCopied) return;
    const timer = setTimeout(() => setIdCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [idCopied]);

  const load = useCallback(async (announce: boolean) => {
    const accessToken = tokenRef.current;
    if (!accessToken) {
      setState({
        account: null,
        loading: false,
        error: 'You need to be signed in to see your account.',
        syncedAt: null,
      });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const account = await api.getAccount(accessToken);
      if (!mounted.current) return;
      // Only a deliberate refresh is worth a confirmation buzz; opening the
      // screen should not vibrate under the user's thumb.
      if (announce) haptics.success();
      setState({ account, loading: false, error: null, syncedAt: Date.now() });
    } catch (error) {
      if (!mounted.current) return;
      if (announce) haptics.error();
      setState((prev) => ({
        ...prev,
        loading: false,
        error: messageFor(error),
      }));
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const copyId = useCallback(async (id: string) => {
    await Clipboard.setStringAsync(id);
    haptics.light();
    setIdCopied(true);
  }, []);

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(tabs)/profile');

  const { account } = state;
  const telco = account?.selectedTelco ?? selectedTelco ?? null;
  const walletLabel = telco ? TELCO_LABELS[telco].wallet : 'Mobile money';
  const syncedIso = state.syncedAt ? new Date(state.syncedAt).toISOString() : null;
  const syncedLabel = syncedIso
    ? `${formatDateLong(syncedIso)} at ${formatTime(syncedIso)}`
    : null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={[
          screenContent,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.huge },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={state.loading && account !== null}
            onRefresh={() => void load(true)}
            tintColor={colors.textMuted}
          />
        }
      >
        <TopBar
          title="Personal information"
          onBack={goBack}
          trailing={
            <IconButton
              icon="sync"
              onPress={() => void load(true)}
              disabled={state.loading}
              accessibilityLabel="Refresh account details"
            />
          }
        />

        {state.loading && !account ? (
          <LoadingState />
        ) : !account ? (
          <EmptyState
            icon="alert"
            title="Couldn't load your account"
            body={state.error ?? 'Something went wrong.'}
            actionLabel="Try again"
            actionIcon="sync"
            onAction={() => void load(true)}
          />
        ) : (
          <>
            {state.error ? (
              <InlineAlert
                tone="warning"
                message={`${state.error} Showing the last details we loaded.`}
                style={styles.warn}
              />
            ) : null}

            <Animated.View entering={FadeIn.duration(320)}>
              <Card style={styles.hero}>
                <Avatar initials={account.initials} size={72} />
                <Text style={styles.name} numberOfLines={2}>
                  {account.fullName || 'Your account'}
                </Text>
                <View style={styles.pillRow}>
                  <View style={styles.walletPill}>
                    {telco ? <TelcoBadge telco={telco} size="sm" /> : null}
                    <Text style={styles.walletText}>{maskPhone(account.phone)}</Text>
                  </View>
                  <Badge
                    label={account.isVerified ? 'Verified' : 'Not verified'}
                    tone={account.isVerified ? 'success' : 'warning'}
                    icon={account.isVerified ? 'checkCircle' : 'clock'}
                    style={styles.centerBadge}
                  />
                </View>
              </Card>
            </Animated.View>

            <Animated.View entering={FadeIn.delay(80).duration(340)} style={styles.section}>
              <GroupLabel>Details</GroupLabel>
              <Card padded={false}>
                <DetailRow label="Full name" value={account.fullName || '—'} />
                <Divider inset={spacing.lg} />
                <DetailRow label={`${walletLabel} number`} value={account.phone || '—'} />
                <Divider inset={spacing.lg} />
                <DetailRow label="Email" value={account.email ?? 'Not added'} />
                <Divider inset={spacing.lg} />
                <DetailRow
                  label="Verification"
                  value={account.isVerified ? 'Verified' : 'Not verified'}
                />
              </Card>
              {!account.isVerified ? (
                <GroupFooter>
                  Verification is confirmed by Envelope. Until then, some limits may apply.
                </GroupFooter>
              ) : null}
            </Animated.View>

            <Animated.View entering={FadeIn.delay(140).duration(340)} style={styles.section}>
              <GroupLabel>User ID</GroupLabel>
              <Card style={styles.idCard}>
                <Text style={styles.idValue} selectable numberOfLines={2}>
                  {account.id}
                </Text>
                <Pressable
                  onPress={() => void copyId(account.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={idCopied ? 'User ID copied' : 'Copy user ID'}
                  style={({ pressed }) => [styles.copyChip, pressed && { opacity: 0.7 }]}
                >
                  <Icon
                    name={idCopied ? 'check' : 'copy'}
                    size={14}
                    color={idCopied ? colors.success : colors.text}
                  />
                  <Text style={[styles.copyText, idCopied && { color: colors.success }]}>
                    {idCopied ? 'Copied' : 'Copy'}
                  </Text>
                </Pressable>
              </Card>
              <GroupFooter>Support may ask for this ID when helping with your account.</GroupFooter>
            </Animated.View>

            {syncedLabel ? (
              <Text style={styles.synced}>Updated {syncedLabel} · Pull down to refresh</Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Shown while the first record is in flight, in the shape of the real rows. */
function LoadingState() {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <Card style={styles.hero}>
        <Skeleton width={72} height={72} radiusOverride={36} />
        <Skeleton width={160} height={17} style={{ marginTop: spacing.lg }} />
        <Skeleton width={120} height={12} style={{ marginTop: spacing.md }} />
      </Card>
      <View style={styles.section}>
        <Skeleton width={80} height={11} />
        <Card style={{ marginTop: spacing.sm, gap: spacing.lg }}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={styles.skeletonRow}>
              <Skeleton width={96} height={13} />
              <Skeleton width={120} height={13} />
            </View>
          ))}
        </Card>
      </View>
    </>
  );
}

/** Turns an ApiError into a sentence worth showing a user. */
function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return 'Your session has expired. Please sign in again.';
    }
    if (error.isNetworkError) {
      return "We couldn't reach Envelope. Check your connection.";
    }
    return error.message;
  }
  return "We couldn't load your account. Please try again.";
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    warn: {
      marginBottom: spacing.lg,
    },
    section: {
      marginTop: spacing.xxl,
    },
    hero: {
      alignItems: 'center',
      paddingTop: spacing.xxl,
      paddingBottom: spacing.xxl,
    },
    name: {
      ...type.headline,
      color: colors.text,
      marginTop: spacing.lg,
      textAlign: 'center',
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    walletPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingLeft: 3,
      paddingRight: spacing.md,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: colors.backgroundSecondary,
    },
    walletText: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
      letterSpacing: 0.4,
    },
    centerBadge: {
      alignSelf: 'center',
    },
    idCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    idValue: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      color: colors.text,
      flex: 1,
    },
    copyChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      height: 34,
      paddingHorizontal: spacing.md,
      borderRadius: 10,
      backgroundColor: colors.backgroundSecondary,
    },
    copyText: {
      ...type.meta,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    synced: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.xxl,
    },
    skeletonRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
  });
