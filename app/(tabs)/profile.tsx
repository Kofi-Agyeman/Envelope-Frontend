import React, { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import type { IconName } from '@/components/Icon';
import { Icon } from '@/components/Icon';
import {
  Card,
  GroupLabel,
  ListGroup,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  screenContent,
} from '@/components/ui';
import { PrimaryButton } from '@/components/PrimaryButton';
import type { Palette, ThemeMode, TelcoSupport } from '@/constants/theme';
import { TELCO_COLORS } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums, type } from '@/constants/typography';
import { maskPhone } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';
import { useData } from '@/store/data';
import type { UserPreferences } from '@/types';

import mtnLogo from '@/assets/telcos/mtn.png';
import telecelLogo from '@/assets/telcos/telecel.png';
import atLogo from '@/assets/telcos/at.png';

const TELCO_LOGOS: Record<TelcoSupport, number> = {
  MTN: mtnLogo,
  Telecel: telecelLogo,
  AT: atLogo,
};

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
  { value: 'system', label: 'Auto', icon: 'system' },
];

type PrefRow = { icon: IconName; label: string; subtitle: string; pref: keyof UserPreferences };

const SECURITY_ROWS: PrefRow[] = [
  {
    icon: 'eyeOff',
    label: 'Hide balance',
    subtitle: 'Mask your balance on Home',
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

const TELCO_OPTIONS: { value: TelcoSupport; label: string }[] = [
  { value: 'MTN', label: 'MTN Mobile Money' },
  { value: 'Telecel', label: 'Telecel Cash' },
  { value: 'AT', label: 'AirtelTigo Money' },
];

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, preferences, setPreference, signOut, selectedTelco, setSelectedTelco, biometricAvailable, biometricEnrolled, biometricSignInEnabled, toggleBiometrics } = useAuth();
  const { envelopes } = useData();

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

  const completed = envelopes.filter((e) => e.status === 'completed').length;
  const waiting = envelopes.filter((e) => e.status === 'waiting').length;

  const getPhoneForTelco = (telco: TelcoSupport): string | null => {
    switch (telco) {
      case 'MTN':
        return profile?.mtnPhone ?? null;
      case 'Telecel':
        return profile?.telecelPhone ?? null;
      case 'AT':
        return profile?.atPhone ?? null;
    }
  };

  const isTelcoActive = (telco: TelcoSupport): boolean => {
    return !!getPhoneForTelco(telco);
  };

  const handleTelcoSelect = useCallback((telco: TelcoSupport) => {
    haptics.light();
    setSelectedTelco(telco);
  }, [setSelectedTelco]);

  const renderTelcoRow = (telco: TelcoSupport) => {
    const phone = getPhoneForTelco(telco);
    const isActive = isTelcoActive(telco);
    const isSelected = selectedTelco === telco;
    const telcoColor = TELCO_COLORS[telco].primary;
    const option = TELCO_OPTIONS.find((o) => o.value === telco)!;

    return (
      <ListRow
        key={telco}
        leading={
          <View style={[styles.telcoLogoWrap, { backgroundColor: isSelected ? telcoColor : TELCO_COLORS[telco].primaryMuted }]}>
            <Image source={TELCO_LOGOS[telco]} style={styles.telcoLogo} />
          </View>
        }
        title={option.label}
        subtitle={isActive ? maskPhone(phone!) : 'Not linked'}
        trailing={
          isSelected
            ? <View style={styles.selectedBadge}><Text style={styles.selectedText}>Active</Text></View>
            : isActive
              ? <Pressable onPress={() => handleTelcoSelect(telco)} style={styles.selectButton}><Text style={styles.selectText}>Select</Text></Pressable>
              : <Pressable onPress={() => void router.push(`/add-number/${telco}`)} style={styles.addButtonRow}><Text style={styles.addText}>Add number</Text></Pressable>
        }
        onPress={isActive ? () => handleTelcoSelect(telco) : undefined}
      />
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        screenContent,
        { paddingTop: insets.top + spacing.xl, paddingBottom: spacing.xxxl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Profile" />

      <Animated.View entering={FadeIn.duration(320)}>
        <Card style={styles.identityCard}>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile?.initials ?? 'EN'}</Text>
            </View>
            <View style={styles.identityText}>
              <Text style={styles.name} numberOfLines={1}>
                {profile?.fullName ?? 'Sender'}
              </Text>
              {profile?.email ? (
                <Text style={styles.email} numberOfLines={1}>
                  {profile.email}
                </Text>
              ) : null}
              <View style={styles.walletPill}>
                <View style={styles.telcoMark}>
                  <Text style={styles.telcoMarkText}>
                    {selectedTelco || '—'}
                  </Text>
                </View>
                <Text style={styles.walletText}>
                  {profile && selectedTelco && getPhoneForTelco(selectedTelco)
                    ? maskPhone(getPhoneForTelco(selectedTelco)!)
                    : profile
                    ? maskPhone(profile.phone)
                    : '•••• 0000'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.stats}>
            <Stat value={envelopes.length} label="Envelopes" />
            <View style={styles.statDivider} />
            <Stat value={completed} label="Completed" />
            <View style={styles.statDivider} />
            <Stat value={waiting} label="Waiting" />
          </View>
        </Card>
      </Animated.View>

      <View style={styles.section}>
        <GroupLabel>Phone Numbers</GroupLabel>
        <ListGroup>
          {TELCO_OPTIONS.map((opt) => renderTelcoRow(opt.value))}
        </ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Account</GroupLabel>
        <ListGroup>
          <ListRow
            icon="profile"
            title="Personal information"
            subtitle={profile?.fullName}
            value={profile?.isVerified ? 'Verified' : undefined}
            onPress={() => router.push('/account')}
          />
          <ListRow
            icon="lock"
            title="Password"
            subtitle="Change your sign-in password"
            onPress={() => {
              haptics.light();
              void router.push('/change-password');
            }}
          />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Security & privacy</GroupLabel>
        <ListGroup>
          {SECURITY_ROWS.map(renderSwitch)}
          <ListRow
            icon="fingerprint"
            title="Biometric sign-in"
            subtitle={
              !biometricAvailable
                ? 'Not available on this device'
                : !biometricEnrolled
                  ? 'No biometrics enrolled'
                  : biometricSignInEnabled
                    ? 'Face ID / fingerprint enabled'
                    : 'Tap to enable'
            }
            trailing={
              <Switch
                value={biometricSignInEnabled}
                onValueChange={async (value) => {
                  try {
                    await toggleBiometrics(value);
                    haptics.light();
                  } catch (e) {
                    haptics.error();
                    void Alert.alert(
                      'Biometrics',
                      e instanceof Error ? e.message : 'Failed to change biometric setting.',
                      [{ text: 'OK', style: 'cancel' }],
                    );
                  }
                }}
                trackColor={{ false: colors.borderStrong, true: colors.success }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.borderStrong}
                accessibilityLabel="Biometric sign-in"
              />
            }
          />
        </ListGroup>
      </View>
      <View style={styles.section}>
        <GroupLabel>Preferences</GroupLabel>
        <ListGroup>
          {PREFERENCE_ROWS.map(renderSwitch)}
          <View style={styles.themeRow}>
            <Text style={styles.themeLabel}>Appearance</Text>
            <SegmentedControl<ThemeMode>
              value={mode}
              onChange={setMode}
              options={THEME_OPTIONS}
            />
          </View>
        </ListGroup>
      </View>

      <View style={styles.section}>
        <GroupLabel>Support</GroupLabel>
        <ListGroup>
          <ListRow icon="help" title="Help centre" />
          <ListRow icon="document" title="Terms & privacy" />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <ListGroup>
          <ListRow icon="logout" title="Log out" destructive onPress={handleSignOut} />
        </ListGroup>
      </View>

      <Text style={styles.version}>Envelope · v1.0.0</Text>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stat}>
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
    identityCard: {
      padding: 0,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      padding: spacing.xl,
    },
    identityText: {
      flex: 1,
      gap: 2,
    },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontFamily: fontFamily.semibold,
      fontSize: 22,
      color: colors.primary,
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
    walletPill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: spacing.sm,
      marginTop: spacing.sm,
      paddingLeft: 4,
      paddingRight: spacing.md,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.backgroundSecondary,
    },
    telcoMark: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    telcoMarkText: {
      fontFamily: fontFamily.extrabold,
      fontSize: 9,
      letterSpacing: 0.4,
      color: colors.onPrimary,
    },
    walletText: {
      ...type.meta,
      fontFamily: fontFamily.medium,
      color: colors.textSecondary,
      letterSpacing: 0.5,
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
    selectButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    selectText: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    addButtonRow: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    addText: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    telcoLogoWrap: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    telcoLogo: {
      width: 28,
      height: 28,
      resizeMode: 'contain',
    },
    selectedBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.sm,
      backgroundColor: colors.success,
    },
    selectedText: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: '#FFFFFF',
    },
    themeRow: {
      padding: spacing.lg,
      gap: spacing.md,
    },
    themeLabel: {
      ...type.bodyMedium,
      color: colors.text,
    },
    version: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.xxl,
    },
    modalOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.md,
      zIndex: 1000,
    },
    modal: {
      width: '100%',
      maxWidth: 400,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
    },
    modalTitle: {
      ...type.bodyMedium,
      fontFamily: fontFamily.semibold,
      flex: 1,
      textAlign: 'center',
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeText: {
      fontSize: 18,
      fontWeight: '600' as const,
    },
    modalContent: {
      padding: spacing.lg,
      gap: spacing.lg,
    },
    telcoSelector: {
      flexDirection: 'row',
      gap: spacing.sm,
      justifyContent: 'center',
    },
    telcoOption: {
      flex: 1,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      borderWidth: 2,
      alignItems: 'center',
    },
    telcoOptionText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
    },
    inputGroup: {
      gap: spacing.xs,
    },
    inputLabel: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    textInput: {
      ...type.body,
      height: 50,
      paddingHorizontal: spacing.md,
      borderWidth: 2,
      borderRadius: radius.md,
      backgroundColor: colors.background,
      color: colors.text,
    },
    inputHint: {
      ...type.meta,
      color: colors.textMuted,
      textAlign: 'right',
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.md,
      borderRadius: radius.md,
      borderWidth: 1,
    },
    errorText: {
      ...type.caption,
      color: colors.error,
      flex: 1,
    },
    modalActions: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    cancelButton: {
      flex: 1,
    },
    submitButton: {
      flex: 1,
    },
  });