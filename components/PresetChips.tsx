import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/theme';
import { useThemedStyles } from '@/store/theme';
import { radius, spacing } from '@/constants/layout';
import { fontFamily, tabularNums } from '@/constants/typography';
import { AMOUNT, currency } from '@/constants/config';
import { haptics } from '@/utils/haptics';

type Props = {
  /** The highlighted amount, or null when the chips are shortcuts. */
  value: number | null;
  onSelect: (amount: number) => void;
  presets?: readonly number[];
};

/** One evenly divided row of quick amounts. */
export function PresetChips({
  value,
  onSelect,
  presets = AMOUNT.presets,
}: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Quick amounts">
      {presets.map((preset) => {
        const active = preset === value;
        return (
          <Pressable
            key={preset}
            onPress={() => {
              haptics.light();
              onSelect(preset);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${currency.code} ${preset}`}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && !active && styles.chipPressed,
            ]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{preset}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    chip: {
      flex: 1,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipPressed: {
      backgroundColor: colors.backgroundSecondary,
    },
    label: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      ...tabularNums,
      color: colors.text,
    },
    labelActive: {
      color: colors.onPrimary,
      fontFamily: fontFamily.semibold,
    },
  });

export default PresetChips;
