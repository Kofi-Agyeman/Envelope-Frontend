import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ReturnKeyTypeOptions,
} from 'react-native';
import { Icon } from '@/components/Icon';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, type } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useThemedStyles, useTheme } from '@/store/theme';

type Props = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'number-pad';
  autoComplete?: 'tel' | 'password' | 'email' | 'name' | 'new-password' | 'off';
  prefix?: string;
  /** Trailing control inside the input, e.g. the password toggle. */
  accessory?: React.ReactNode;
  onSubmitEditing?: () => void;
  /** Inline validation message shown under the input. */
  error?: string | null;
  hint?: string;
  autoCapitalize?: 'none' | 'words' | 'sentences';
  returnKeyType?: ReturnKeyTypeOptions;
  maxLength?: number;
  autoFocus?: boolean;
  /** Shown to the right of the label, e.g. "Optional". */
  labelAside?: string;
  testID?: string;
};

/** Labelled text input used across every form. */
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType = 'default',
  autoComplete,
  prefix,
  accessory,
  onSubmitEditing,
  error,
  hint,
  autoCapitalize = 'none',
  returnKeyType = 'next',
  maxLength,
  autoFocus,
  labelAside,
  testID,
}: Props) {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {labelAside ? <Text style={styles.labelAside}>{labelAside}</Text> : null}
      </View>
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputWrapFocused,
          error ? styles.inputWrapError : null,
        ]}
      >
        {prefix ? (
          <View style={styles.prefixWrap}>
            <Text style={styles.prefix}>{prefix}</Text>
          </View>
        ) : null}
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoFocus={autoFocus}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          style={styles.input}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
        />
        {accessory}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <Icon name="alert" size={13} color={colors.error} strokeWidth={2.2} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Standard show/hide affordance for password inputs. */
export function PasswordToggle({
  secure,
  onPress,
}: {
  secure: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={secure ? 'Show password' : 'Hide password'}
      style={({ pressed }) => pressed && { opacity: 0.6 }}
    >
      <Icon name={secure ? 'eye' : 'eyeOff'} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    field: {
      gap: spacing.sm - 1,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
    },
    fieldLabel: {
      ...type.caption,
      fontFamily: fontFamily.semibold,
      color: colors.text,
    },
    labelAside: {
      ...type.meta,
      color: colors.textMuted,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      height: 48,
      paddingHorizontal: spacing.md + 2,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    inputWrapFocused: {
      borderColor: colors.primary,
      borderWidth: 1.5,
      paddingHorizontal: spacing.md + 1.5,
    },
    inputWrapError: {
      borderColor: colors.error,
    },
    prefixWrap: {
      paddingRight: spacing.md,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      alignSelf: 'stretch',
      justifyContent: 'center',
    },
    prefix: {
      ...type.bodyMedium,
      color: colors.textSecondary,
    },
    input: {
      flex: 1,
      ...type.body,
      fontSize: 15,
      color: colors.text,
      padding: 0,
      height: '100%',
      // Removes the browser focus ring; the wrapper draws its own.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
    messageRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    error: {
      ...type.meta,
      fontFamily: fontFamily.medium,
      color: colors.error,
      flexShrink: 1,
    },
    hint: {
      ...type.meta,
      color: colors.textMuted,
    },
  });

export default Field;
