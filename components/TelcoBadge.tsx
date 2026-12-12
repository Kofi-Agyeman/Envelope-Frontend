import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fontFamily } from '@/constants/typography';
import { TELCO_COLORS, TELCO_LABELS, type TelcoSupport } from '@/constants/theme';

/**
 * The network's mark: its short name on its brand colour. Always drawn in the
 * network's own colours, independent of the active theme, so MTN stays yellow
 * even while another network is selected.
 */
export function TelcoBadge({
  telco,
  size = 'md',
  muted,
}: {
  telco: TelcoSupport;
  size?: 'sm' | 'md' | 'lg';
  /** Faded fill for a network that is not linked yet. */
  muted?: boolean;
}) {
  const palette = TELCO_COLORS[telco];
  const dims = SIZES[size];
  return (
    <View
      style={[
        styles.badge,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: dims.radius,
          backgroundColor: muted ? palette.primaryMuted : palette.primary,
        },
      ]}
      accessible
      accessibilityLabel={TELCO_LABELS[telco].name}
    >
      <Text
        allowFontScaling={false}
        style={[
          styles.text,
          {
            fontSize: telco === 'Telecel' ? dims.font - 2 : dims.font,
            color: muted ? palette.accent : palette.onPrimary,
          },
        ]}
      >
        {telco === 'Telecel' ? 'TCL' : TELCO_LABELS[telco].short}
      </Text>
    </View>
  );
}

const SIZES = {
  sm: { box: 26, radius: 7, font: 9 },
  md: { box: 34, radius: 10, font: 11 },
  lg: { box: 44, radius: 13, font: 13 },
} as const;

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fontFamily.extrabold,
    letterSpacing: 0.3,
  },
});

export default TelcoBadge;
