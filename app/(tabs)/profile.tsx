import React, { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import Constants from 'expo-constants';
import type { IconName } from '@/components/Icon';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TelcoBadge } from '@/components/TelcoBadge';
import {
  Avatar,
  Badge,
  Card,
  GroupFooter,
  GroupLabel,
  ListGroup,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  screenContent,
} from '@/components/ui';
import type { Palette, ThemeMode } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { walletsFor } from '@/utils/wallet';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import type { UserPreferences } from '@/types';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
  { value: 'system', label: 'Auto', icon: 'system' },
];

type PrefRow = { icon: IconName; label: string; subtitle: string; pref: keyof UserPreferences };

const SECURITY_ROWS: PrefRow[] = [
  {
    icon: 'eyeOff',
    label: 'Hide amounts',
    subtitle: 'Mask money figures across the app',
    pref: 'hideBalance',
  },
];

const PREFERENCE_ROWS: PrefRow[] = [
  {
    icon: 'bell',
    label: 'Push notifications',
    subtitle: 'Claims and completed payments',
    pref: 'pushNotifications',
  },
  {
    icon: 'haptics',
    label: 'Haptic feedback',
    subtitle: 'Vibrate on taps and confirmations',
    pref: 'hapticFeedback',
  },
];

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

/** A one-button message that also works on web, where `Alert.alert` is a no-op. */
function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message, [{ text: 'OK', style: 'cancel' }]);
  }
}

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    profile,
    preferences,
    setPreference,
    signOut,
    selectedTelco,
    setSelectedTelco,
    biometricAvailable,
    biometricEnrolled,
    biometricSignInEnabled,
    toggleBiometrics,
  } = useAuth();
  const { envelopes } = useData();
  const [biometricBusy, setBiometricBusy] = useState(false);

  const wallets = walletsFor(profile);
  const completed = envelopes.filter((e) => e.status === 'completed').length;
  const waiting = envelopes.filter(
    (e) => e.status === 'waiting' || e.status === 'claimed' || e.status === 'processing',
  ).length;

  const biometricSubtitle = !biometricAvailable
    ? 'Not available on this device'
    : !biometricEnrolled
      ? 'Set up Face ID or a fingerprint on this device first'
      : biometricSignInEnabled
        ? 'Face ID / fingerprint is on'
        : 'Use Face ID or fingerprint';

  const handleBiometricToggle = useCallback(
    async (value: boolean) => {
      if (biometricBusy) return;
      setBiometricBusy(true);
      try {
        await toggleBiometrics(value);
        haptics.light();
      } catch (e) {
        haptics.error();
        notify(
          'Biometric sign-in',
          e instanceof Error ? e.message : "We couldn't change biometric sign-in.",
        );
      } finally {
        setBiometricBusy(false);
      }
    },
    [biometricBusy, toggleBiometrics],
  );

  const handleSignOut = useCallback(() => {
    haptics.medium();
    const run = () => {
      void signOut().then(() => router.replace('/(auth)/login'));
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Log out? You will need to sign in again to send envelopes.')) run();
    } else if (typeof Alert?.alert === 'function') {
      Alert.alert('Log out', 'You will need to sign in again to send envelopes.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: run },
      ]);
    } else {
      run();
    }
  }, [router, signOut]);

  const renderSwitch = (row: PrefRow) => (
    <ListRow
      key={row.pref}
      icon={row.icon}
      title={row.label}
      subtitle={row.subtitle}
      trailing={
        <Switch
          value={preferences[row.pref]}
          onValueChange={(value) => {
            haptics.light();
            setPreference(row.pref, value);
          }}
          trackColor={{ false: colors.borderStrong, true: colors.success }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={colors.borderStrong}
          accessibilityLabel={row.label}
        />
      }
    />
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        screenContent,
        { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxxl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Profile" />

      <Animated.View entering={FadeIn.duration(320)}>
        <Card padded={false}>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/account');
            }}
            accessibilityRole="button"
            accessibilityLabel="View personal information"
            style={({ pressed }) => [styles.identity, pressed && styles.identityPressed]}
          >
            <Avatar initials={profile?.initials || 'EN'} size={60} />
            <View style={styles.identityText}>
              <Text style={styles.name} numberOfLines={1}>
                {profile?.fullName || 'Your account'}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {profile?.email || (profile ? maskPhone(profile.phone) : '')}
              </Text>
              <Badge
                label={profile?.isVerified ? 'Verified' : 'Not verified'}
                tone={profile?.isVerified ? 'success' : 'warning'}
                icon={profile?.isVerified ? 'checkCircle' : 'clock'}
                style={styles.verifyBadge}
              />
            </View>
            <Icon name="chevronForward" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.stats}>
            <Stat value={envelopes.length} label="Sent" />
            <View style={styles.statDivider} />
            <Stat value={completed} label="Delivered" />
            <View style={styles.statDivider} />
            <Stat value={waiting} label="Open" />
          </View>
        </Card>
      </Animated.View>

      <View style={styles.section}>
        <GroupLabel>Mobile money wallets</GroupLabel>
        <ListGroup>
          {wallets.map((wallet) => {
            const isDefault = wallet.linked && selectedTelco === wallet.telco;
            return (
              <ListRow
                key={wallet.telco}
                leading={<TelcoBadge telco={wallet.telco} muted={!wallet.linked} />}
                title={wallet.name}
                subtitle={wallet.linked ? maskPhone(wallet.phone ?? '') : 'Not linked'}
                accessibilityLabel={
                  wallet.linked
                    ? `${wallet.name}, ${maskPhone(wallet.phone ?? '')}${isDefault ? ', default wallet' : ', set as default'}`
                    : `Link a ${wallet.name} number`
                }
                onPress={() => {
                  if (!wallet.linked) {
                    router.push(`/add-number/${wallet.telco}`);
                    return;
                  }
                  if (!isDefault) setSelectedTelco(wallet.telco);
                }}
                trailing={
                  wallet.linked ? (
                    isDefault ? (
                      <Badge label="Default" tone="brand" icon="check" />
                    ) : (
                      <Text style={styles.makeDefault}>Set default</Text>
                    )
                  ) : (
                    <View style={styles.linkPill}>
                      <Icon name="plus" size={13} color={colors.text} strokeWidth={2.4} />
                      <Text style={styles.linkPillText}>Link</Text>
                    </View>
                  )
                }
              />
            );
          })}
        </ListGroup>
        <GroupFooter>Envelopes are paid from your default wallet.</GroupFooter>
      </View>

      <View style={styles.section}>
        <GroupLabel>Account</GroupLabel>
        <ListGroup>
          <ListRow
            icon="profile"
            title="Personal information"
            subtitle="Name, number and email"
            onPress={() => router.push('/account')}
          />
          <ListRow
            icon="key"
            title="Password"
            subtitle="Send yourself a reset link"
            onPress={() => router.push('/change-password')}
          />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Security & privacy</GroupLabel>
        <ListGroup>
          <ListRow
            icon="fingerprint"
            title="Biometric sign-in"
            subtitle={biometricSubtitle}
            trailing={
              <Switch
                value={biometricSignInEnabled}
                disabled={biometricBusy || !biometricAvailable || !biometricEnrolled}
                onValueChange={(value) => void handleBiometricToggle(value)}
                trackColor={{ false: colors.borderStrong, true: colors.success }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.borderStrong}
                accessibilityLabel="Biometric sign-in"
              />
            }
          />
          {SECURITY_ROWS.map(renderSwitch)}
        </ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Preferences</GroupLabel>
        <ListGroup>{PREFERENCE_ROWS.map(renderSwitch)}</ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Appearance</GroupLabel>
        <Card>
          <SegmentedControl<ThemeMode>
            value={mode}
            onChange={setMode}
            options={THEME_OPTIONS}
          />
          <Text style={styles.themeHint}>
            Auto follows your device&apos;s light or dark setting.
          </Text>
        </Card>
      </View>

      <View style={styles.section}>
        <GroupLabel>Support</GroupLabel>
        <ListGroup>
          <ListRow icon="help" title="Help centre" value="Coming soon" />
          <ListRow icon="document" title="Terms & privacy" value="Coming soon" />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <PrimaryButton
          label="Log out"
          variant="danger"
          size="md"
          onPress={handleSignOut}
          icon={<Icon name="logout" size={18} color={colors.error} />}
        />
      </View>

      <Text style={styles.version}>Envelope · Version {APP_VERSION}</Text>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      padding: spacing.xl,
    },
    identityPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    identityText: {
      flex: 1,
      gap: 2,
    },
    name: {
      ...type.sectionTitle,
      color: colors.text,
    },
    email: {
      ...type.caption,
      fontFamily: fontFamily.regular,
      color: colors.textSecondary,
    },
    verifyBadge: {
      marginTop: spacing.xs + 2,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    statValue: {
      ...type.sectionTitle,
      ...tabularNums,
      fontFamily: fontFamily.bold,
      color: colors.text,
    },
    statLabel: {
      ...type.meta,
      color: colors.textMuted,
    },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      height: 28,
      backgroundColor: colors.border,
    },
    section: {
      marginTop: spacing.xxl,
    },
    makeDefault: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    linkPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.md,
      height: 30,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    linkPillText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    themeHint: {
      ...type.meta,
      color: colors.textMuted,
      marginTop: spacing.md,
    },
    version: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.xl,
    },
  });
