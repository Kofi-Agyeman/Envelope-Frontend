import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Field } from '@/components/Field';
import { FormHeader, FormScreen } from '@/components/FormScreen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TelcoBadge } from '@/components/TelcoBadge';
import { InlineAlert, TopBar } from '@/components/ui';
import type { Palette, TelcoSupport } from '@/constants/theme';
import { TELCO_LABELS, TELCO_ORDER } from '@/constants/theme';
import { useThemedStyles } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import { haptics } from '@/utils/haptics';
import { useAuth } from '@/store/auth';

const isTelco = (value: string | undefined): value is TelcoSupport =>
  !!value && (TELCO_ORDER as string[]).includes(value);

/**
 * Links a mobile money number to the account. The route's `[telco]` picks the
 * network that starts selected (`/add-number/Telecel`); the user can switch.
 */
export default function AddNumberScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { addNumber } = useAuth();
  const params = useLocalSearchParams<{ telco: string }>();

  const [telco, setTelco] = useState<TelcoSupport>(isTelco(params.telco) ? params.telco : 'MTN');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const digits = phoneNumber.replace(/\D/g, '');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

  const handleSubmit = useCallback(async () => {
    if (digits.length < 10 || adding) return;
    setAdding(true);
    setError(null);
    try {
      await addNumber({ phone_number: phoneNumber.trim(), telco_support: telco });
      haptics.success();
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/profile');
    } catch (e) {
      haptics.error();
      setError(e instanceof Error ? e.message : "We couldn't link that number. Please try again.");
    } finally {
      setAdding(false);
    }
  }, [adding, addNumber, digits.length, phoneNumber, router, telco]);

  return (
    <FormScreen
      top={<TopBar title="Link a number" onBack={goBack} />}
      footer={
        <PrimaryButton
          label="Link number"
          loadingLabel="Linking…"
          onPress={handleSubmit}
          loading={adding}
          disabled={digits.length < 10}
          testID="add-number-submit"
        />
      }
    >
      <FormHeader
        icon="phone"
        title="Link a mobile money number"
        subtitle="Envelopes you create are paid from this number when the recipient claims them."
        style={styles.header}
      />

      <Text style={styles.label}>Network</Text>
      <View style={styles.networkRow} accessibilityRole="radiogroup">
        {TELCO_ORDER.map((option) => {
          const selected = telco === option;
          return (
            <Pressable
              key={option}
              onPress={() => {
                haptics.light();
                setTelco(option);
                setError(null);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={TELCO_LABELS[option].name}
              style={({ pressed }) => [
                styles.networkOption,
                selected && styles.networkOptionSelected,
                pressed && !selected && styles.networkOptionPressed,
              ]}
            >
              <TelcoBadge telco={option} size="sm" />
              <Text style={[styles.networkText, selected && styles.networkTextSelected]}>
                {TELCO_LABELS[option].short}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Field
        label={`${TELCO_LABELS[telco].wallet} number`}
        value={phoneNumber}
        onChangeText={(value) => {
          setPhoneNumber(value);
          if (error) setError(null);
        }}
        placeholder="024 563 4567"
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={15}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        hint={`${Math.min(digits.length, 10)} of 10 digits`}
        testID="add-number-phone"
      />

      {error ? <InlineAlert tone="error" message={error} style={styles.alert} /> : null}
    </FormScreen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      marginTop: spacing.md,
      marginBottom: spacing.xxl,
    },
    label: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    networkRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    networkOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      height: 50,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    networkOptionSelected: {
      borderColor: colors.primary,
    },
    networkOptionPressed: {
      backgroundColor: colors.surfaceMuted,
    },
    networkText: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.textSecondary,
    },
    networkTextSelected: {
      color: colors.text,
    },
    alert: {
      marginTop: spacing.lg,
    },
  });
