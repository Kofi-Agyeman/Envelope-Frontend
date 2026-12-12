import React, { useCallback, useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import Constants from 'expo-constants';
import type { IconName } from '@/components/Icon';
import { Icon } from '@/components/Icon';
import { Field } from '@/components/Field';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Sheet } from '@/components/Sheet';
import { TelcoBadge } from '@/components/TelcoBadge';
import {
  Avatar,
  Badge,
  Card,
  GroupFooter,
  GroupLabel,
  InlineAlert,
  ListGroup,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  screenContent,
} from '@/components/ui';
import type { Palette, ThemeMode, TelcoSupport } from '@/constants/theme';
import { TELCO_LABELS, TELCO_ORDER } from '@/constants/theme';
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
    icon: 'fingerprint',
    label: 'Biometric sign-in',
    subtitle: 'Use Face ID or fingerprint',
    pref: 'biometricsEnabled',
  },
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

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ link?: string }>();
  const {
    profile,
    preferences,
    setPreference,
    signOut,
    selectedTelco,
    setSelectedTelco,
    addNumber,
  } = useAuth();
  const { envelopes } = useData();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [newPhoneNumber, setNewPhoneNumber] = useState('');
  const [newTelco, setNewTelco] = useState<TelcoSupport>('MTN');
  const [addingNumber, setAddingNumber] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const wallets = walletsFor(profile);
  const completed = envelopes.filter((e) => e.status === 'completed').length;
  const waiting = envelopes.filter(
    (e) => e.status === 'waiting' || e.status === 'claimed' || e.status === 'processing',
  ).length;

  const openAddNumber = useCallback(
    (telco?: TelcoSupport) => {
      const firstUnlinked = walletsFor(profile).find((w) => !w.linked)?.telco;
      setNewTelco(telco ?? firstUnlinked ?? selectedTelco ?? 'MTN');
      setNewPhoneNumber('');
      setAddError(null);
      setSheetOpen(true);
    },
    [profile, selectedTelco],
  );

  // Home's "Link a number" lands here with `?link=1`; open the sheet once the
  // tab transition has settled, and clear the flag so returning to the tab
  // does not reopen it.
  useEffect(() => {
    if (params.link !== '1') return;
    const timer = setTimeout(() => {
      openAddNumber();
      router.setParams({ link: undefined });
    }, 220);
    return () => clearTimeout(timer);
  }, [openAddNumber, params.link, router]);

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

  const handleAddNumber = useCallback(async () => {
    const digits = newPhoneNumber.replace(/\D/g, '');
    if (digits.length < 10 || addingNumber) return;
    setAddingNumber(true);
    setAddError(null);
    try {
      await addNumber({ phone_number: newPhoneNumber.trim(), telco_support: newTelco });
      haptics.success();
      setSheetOpen(false);
      setNewPhoneNumber('');
    } catch (e) {
      haptics.error();
      setAddError(e instanceof Error ? e.message : "We couldn't link that number. Please try again.");
    } finally {
      setAddingNumber(false);
    }
  }, [newPhoneNumber, newTelco, addNumber, addingNumber]);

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

  const cleanPhone = newPhoneNumber.replace(/\D/g, '');

  return (
    <>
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
                      openAddNumber(wallet.telco);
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
          <GroupFooter>
            Envelopes are paid from your default wallet. The app takes on its network colour.
          </GroupFooter>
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
          <ListGroup>{SECURITY_ROWS.map(renderSwitch)}</ListGroup>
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

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        dismissible={!addingNumber}
        title="Link a mobile money number"
        subtitle="Envelopes you create are paid from this number."
      >
        <Text style={styles.sheetLabel}>Network</Text>
        <View style={styles.networkRow} accessibilityRole="radiogroup">
          {TELCO_ORDER.map((telco) => {
            const selected = newTelco === telco;
            return (
              <Pressable
                key={telco}
                onPress={() => {
                  haptics.light();
                  setNewTelco(telco);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={TELCO_LABELS[telco].name}
                style={[
                  styles.networkOption,
                  selected && {
                    borderColor: colors.text,
                  },
                ]}
              >
                <TelcoBadge telco={telco} size="sm" />
                <Text style={[styles.networkText, selected && styles.networkTextActive]}>
                  {TELCO_LABELS[telco].short}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          label={`${TELCO_LABELS[newTelco].wallet} number`}
          value={newPhoneNumber}
          onChangeText={setNewPhoneNumber}
          placeholder="024 563 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={15}
          returnKeyType="done"
          onSubmitEditing={handleAddNumber}
          hint={`${Math.min(cleanPhone.length, 10)} of 10 digits`}
          testID="add-number-phone"
        />

        {addError ? <InlineAlert tone="error" message={addError} style={styles.sheetAlert} /> : null}

        <PrimaryButton
          label="Link number"
          loadingLabel="Linking…"
          onPress={handleAddNumber}
          loading={addingNumber}
          disabled={cleanPhone.length < 10}
          style={styles.sheetSubmit}
        />
      </Sheet>
    </>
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
    sheetLabel: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    networkRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    networkOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      height: 48,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    networkText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    networkTextActive: {
      color: colors.text,
    },
    sheetAlert: {
      marginTop: spacing.lg,
    },
    sheetSubmit: {
      marginTop: spacing.xl,
    },
  });
