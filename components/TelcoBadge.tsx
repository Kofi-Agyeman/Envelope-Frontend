import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { TELCO_LABELS, type TelcoSupport } from '@/constants/theme';

import mtnLogo from '@/assets/telcos/mtn.png';
import telecelLogo from '@/assets/telcos/telecel.png';
import atLogo from '@/assets/telcos/at.png';

/**
 * Where each network's mark sits inside its source image, so every logo can
 * be shown as the same-sized square tile. The source files differ a lot: MTN
 * is a square with a white margin, Telecel is a full lockup whose mark is the
 * red "t" circle at the top, AT is a wide wordmark with empty space around it.
 * `cx`/`cy` is the centre of the mark and `extent` its width, in source pixels.
 */
const LOGOS: Record<
  TelcoSupport,
  { source: number; width: number; height: number; cx: number; cy: number; extent: number; fill: number }
> = {
  MTN: { source: mtnLogo, width: 705, height: 705, cx: 352, cy: 352, extent: 635, fill: 1 },
  Telecel: { source: telecelLogo, width: 300, height: 286, cx: 149.5, cy: 79, extent: 102, fill: 0.82 },
  AT: { source: atLogo, width: 240, height: 61, cx: 112, cy: 30, extent: 65, fill: 0.7 },
};

/**
 * A network's logo on a small white tile. Drawn the same in light and dark
 * mode so each brand keeps its real colours.
 */
export function TelcoBadge({
  telco,
  size = 'md',
  muted,
}: {
  telco: TelcoSupport;
  size?: 'sm' | 'md' | 'lg';
  /** Faded for a network that is not linked yet. */
  muted?: boolean;
}) {
  const logo = LOGOS[telco];
  const dims = SIZES[size];
  const scale = (dims.box * logo.fill) / logo.extent;

  return (
    <View
      style={[
        styles.tile,
        { width: dims.box, height: dims.box, borderRadius: dims.radius },
        muted && styles.muted,
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={TELCO_LABELS[telco].name}
    >
      <Image
        source={logo.source}
        style={{
          position: 'absolute',
          width: logo.width * scale,
          height: logo.height * scale,
          left: dims.box / 2 - logo.cx * scale,
          top: dims.box / 2 - logo.cy * scale,
        }}
      />
    </View>
  );
}

const SIZES = {
  sm: { box: 26, radius: 7 },
  md: { box: 34, radius: 9 },
  lg: { box: 44, radius: 12 },
} as const;

const styles = StyleSheet.create({
  tile: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.10)',
  },
  muted: {
    opacity: 0.45,
  },
});

export default TelcoBadge;
