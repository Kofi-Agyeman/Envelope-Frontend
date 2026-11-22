import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader, GroupLabel, screenContent } from '@/components/ui';
import type { Palette, TelcoSupport } from '@/constants/theme';
import { TELCO_COLORS, TELCO_LABELS } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

import mtnLogo from '@/assets/telcos/mtn.png';
import telecelLogo from '@/assets/telcos/telecel.png';
import atLogo from '@/assets/telcos/at.png';

const TELCO_LOGOS: Record<TelcoSupport, number> = {
  MTN: mtnLogo,
  Telecel: telecelLogo,
  AT: atLogo,
};

const VALID_TELCOS: TelcoSupport[] = ['MTN', 'Telecel', 'AT'];

export default function AddNumberTelcoScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addNumber } = useAuth();

  const params = useLocalSearchParams<{ telco: string }>();
  const telcoParam = params.telco;
  const telco = VALID_TELCOS.includes(telcoParam as TelcoSupport) ? (telcoParam as TelcoSupport) : 'MTN';

  const [phoneNumber, setPhoneNumber] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tc = TELCO_COLORS[telco];

  const handleSubmit = useCallback(async () => {
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 10 || adding) return;
    setAdding(true);
    setError(null);
    try {
      await addNumber({ phone_number: phoneNumber.trim(), telco_support: telco });
      haptics.success();
      void router.replace('/(tabs)/profile');
    } catch (e) {
      haptics.error();
      setError(e instanceof Error ? e.message : 'Failed to add number. Please try again.');
    } finally {
      setAdding(false);
    }
  }, [phoneNumber, telco, adding, addNumber, router]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        screenContent,
        { paddingTop: insets.top + spacing.xl, paddingBottom: spacing.xxxl },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Animated.View entering={FadeIn.duration(320)}>
        <ScreenHeader title="Add Number" />
      </Animated.View>

      <View style={styles.telcoSection}>
        <GroupLabel>Network</GroupLabel>
        <View style={[styles.telcoRow, { borderColor: tc.primary, borderWidth: 2 }]}>
          <View style={[styles.telcoLogoWrap, { backgroundColor: tc.primaryFaint }]}>
            <Image source={TELCO_LOGOS[telco]} style={styles.telcoLogo} />
          </View>
          <View style={styles.telcoInfo}>
            <Text style={styles.telcoName}>{TELCO_LABELS[telco]}</Text>
            <Text style={styles.telcoShort}>{telco}</Text>
          </View>
          <Text style={styles.telcoSelected}>Selected</Text>
        </View>
      </View>

      <View style={styles.phoneSection}>
        <GroupLabel>Phone Number</GroupLabel>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Phone Number</Text>
          <TextInput
            style={[styles.textInput, { borderColor: tc.primary }]}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            placeholder="024 563 4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={15}
            autoFocus
          />
          <Text style={styles.inputHint}>
            {phoneNumber.replace(/\D/g, '').length} / 10 digits
          </Text>
        </View>
        {error && (
          <View style={[{ backgroundColor: colors.errorMuted, borderColor: colors.error }, styles.errorBox]}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      <View style={styles.ctaWrap}>
        <PrimaryButton
          label={adding ? 'Adding…' : 'Add Number'}
          onPress={handleSubmit}
          loading={adding}
          disabled={adding || phoneNumber.replace(/\D/g, '').length < 10}
          style={styles.cta}
        />
        <Pressable
          onPress={() => {
            haptics.light();
            router.back();
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          style={styles.cancel}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    telcoSection: {
      marginHorizontal: spacing.md,
    },
    telcoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      borderColor: colors.border,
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
    telcoInfo: {
      flex: 1,
      marginLeft: spacing.md,
      minWidth: 0,
    },
    telcoName: {
      ...type.sectionTitle,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    telcoShort: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      color: colors.textMuted,
    },
    telcoSelected: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.success,
    },
    phoneSection: {
      marginHorizontal: spacing.md,
      marginTop: spacing.xxl,
    },
    inputGroup: {
      gap: spacing.xs,
      marginTop: spacing.md,
    },
    inputLabel: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    textInput: {
      ...type.body,
      height: 56,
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
      marginTop: 2,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
      borderWidth: 1,
      marginTop: spacing.md,
    },
    errorText: {
      ...type.caption,
      fontFamily: fontFamily.medium,
      color: colors.error,
      flex: 1,
    },
    ctaWrap: {
      marginHorizontal: spacing.md,
      marginTop: spacing.xxl,
      gap: spacing.md,
    },
    cta: {
      alignSelf: 'stretch',
    },
    cancel: {
      alignSelf: 'center',
      paddingVertical: spacing.sm,
    },
    cancelText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textMuted,
    },
  });
