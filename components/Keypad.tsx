import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { radius } from '@/constants/layout';
import { fontFamily, tabularNums } from '@/constants/typography';
import type { Palette } from '@/constants/theme';
import { useTheme, useThemedStyles } from '@/store/theme';
import type { AmountKey } from '@/utils/amount';
import { haptics } from '@/utils/haptics';

const ROWS: AmountKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
];

const LABELS: Partial<Record<AmountKey, string>> = { '.': 'Decimal point', back: 'Delete' };

/** Number pad for typing an amount without opening the system keyboard. */
export function Keypad({ onKey, onClear }: { onKey: (key: AmountKey) => void; onClear: () => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key}
              onPress={() => {
                haptics.light();
                onKey(key);
              }}
              onLongPress={key === 'back' ? onClear : undefined}
              accessibilityRole="button"
              accessibilityLabel={LABELS[key] ?? key}
              accessibilityHint={key === 'back' ? 'Hold to clear the amount' : undefined}
              style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
            >
              {key === 'back' ? (
                <Icon name="backspace" size={22} color={colors.text} strokeWidth={1.7} />
              ) : (
                <Text style={styles.label} maxFontSizeMultiplier={1.3}>
                  {key}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
    },
    key: {
      flex: 1,
      height: 54,
      borderRadius: radius.lg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    keyPressed: {
      backgroundColor: colors.backgroundSecondary,
    },
    label: {
      ...tabularNums,
      fontFamily: fontFamily.medium,
      fontSize: 22,
      lineHeight: 28,
      color: colors.text,
    },
  });
