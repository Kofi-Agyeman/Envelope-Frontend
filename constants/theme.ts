export type ThemeMode = 'light' | 'dark' | 'system';

export type TelcoSupport = 'MTN' | 'Telecel' | 'AT';

export const TELCO_COLORS: Record<TelcoSupport, {
  primary: string;
  onPrimary: string;
  primaryDark: string;
  primaryMuted: string;
  primaryFaint: string;
  accent: string;
}> = {
  MTN: {
    primary: '#FFCB05',
    onPrimary: '#14161B',
    primaryDark: '#E5B500',
    primaryMuted: 'rgba(255, 203, 5, 0.18)',
    primaryFaint: 'rgba(255, 203, 5, 0.09)',
    accent: '#8A6A00',
  },
  Telecel: {
    primary: '#E60012',
    onPrimary: '#FFFFFF',
    primaryDark: '#CC0011',
    primaryMuted: 'rgba(230, 0, 18, 0.16)',
    primaryFaint: 'rgba(230, 0, 18, 0.08)',
    accent: '#D10011',
  },
  AT: {
    primary: '#00A651',
    onPrimary: '#FFFFFF',
    primaryDark: '#009448',
    primaryMuted: 'rgba(0, 166, 81, 0.16)',
    primaryFaint: 'rgba(0, 166, 81, 0.08)',
    accent: '#008C44',
  },
};

/** Human names for each network, used wherever a wallet is labelled. */
export const TELCO_LABELS: Record<TelcoSupport, { name: string; short: string; wallet: string }> = {
  MTN: { name: 'MTN Mobile Money', short: 'MTN', wallet: 'MTN MoMo' },
  Telecel: { name: 'Telecel Cash', short: 'Telecel', wallet: 'Telecel Cash' },
  AT: { name: 'AirtelTigo Money', short: 'AT', wallet: 'AT Money' },
};

export const TELCO_ORDER: TelcoSupport[] = ['MTN', 'Telecel', 'AT'];

/**
 * Two palettes built on one rule: neutrals carry the interface, the network's
 * brand colour is reserved for the primary action on a screen and for brand
 * marks.
 *
 * `primary` is a fill colour. Anywhere it would sit on a surface as text or an
 * icon, use `accent`, which is tuned for contrast per scheme (bright yellow on
 * white fails WCAG).
 *
 * Every surface is a flat fill: no gradients, glows or coloured shadows.
 * Depth comes from layered neutrals, hairline borders and one restrained
 * neutral shadow.
 */
export const lightColors = {
  background: '#F4F5F7',
  backgroundSecondary: '#EBEDF1',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F6F7F9',
  /** Raised control fill, e.g. the selected segment of a segmented control. */
  control: '#FFFFFF',

  primary: '#FFCB05',
  onPrimary: '#14161B',
  primaryDark: '#E5B500',
  primaryMuted: 'rgba(255, 203, 5, 0.20)',
  primaryFaint: 'rgba(255, 203, 5, 0.10)',
  accent: '#8A6A00',

  /** Dark brand surface (wallet card, avatar) used in both schemes. */
  ink: '#111318',
  onInk: '#FFFFFF',
  onInkMuted: 'rgba(255, 255, 255, 0.62)',
  inkLine: 'rgba(255, 255, 255, 0.10)',

  text: '#0E1116',
  textSecondary: '#4A5263',
  textMuted: '#848B9A',

  success: '#0F7B55',
  successMuted: 'rgba(15, 123, 85, 0.10)',
  error: '#C4312A',
  errorMuted: 'rgba(196, 49, 42, 0.08)',
  warning: '#A85A08',
  warningMuted: 'rgba(168, 90, 8, 0.10)',
  info: '#2462C7',
  infoMuted: 'rgba(36, 98, 199, 0.09)',

  border: '#E5E7EB',
  borderStrong: '#D3D7DE',
  overlay: 'rgba(10, 12, 16, 0.48)',

  /** Flat fills for the envelope illustration. */
  envelopeBody: '#FFFFFF',
  envelopeFlap: '#F1F2F5',
  envelopeOutline: '#C9CED7',
};

export type Palette = typeof lightColors;

/**
 * Dark mode is deliberately plain: true neutral greys (no blue cast), one card
 * tone on one background, hairline borders for separation and only faint
 * colour tints. Stacking many near-black shades or glowing tints reads as a
 * gradient, so neither is used.
 */
export const darkColors: Palette = {
  background: '#0C0C0E',
  backgroundSecondary: '#202024',
  surface: '#161618',
  surfaceElevated: '#1C1C1F',
  surfaceMuted: '#1C1C1F',
  control: '#34343A',

  primary: '#FFCB05',
  onPrimary: '#14161B',
  primaryDark: '#E5B500',
  primaryMuted: 'rgba(255, 203, 5, 0.10)',
  primaryFaint: 'rgba(255, 203, 5, 0.05)',
  accent: '#FFCB05',

  /** Same tone as every other card: the wallet card stands out by content. */
  ink: '#161618',
  onInk: '#F2F2F3',
  onInkMuted: '#9A9AA2',
  inkLine: '#26262A',

  text: '#F2F2F3',
  textSecondary: '#A0A0A8',
  textMuted: '#6B6B73',

  success: '#3DBE8B',
  successMuted: 'rgba(61, 190, 139, 0.10)',
  error: '#EF6A62',
  errorMuted: 'rgba(239, 106, 98, 0.10)',
  warning: '#E9A23B',
  warningMuted: 'rgba(233, 162, 59, 0.10)',
  info: '#6CA2F5',
  infoMuted: 'rgba(108, 162, 245, 0.10)',

  border: '#26262A',
  borderStrong: '#34343A',
  overlay: 'rgba(0, 0, 0, 0.66)',

  envelopeBody: '#26262A',
  envelopeFlap: '#2F2F34',
  envelopeOutline: '#47474E',
};

/** `#RRGGBB` -> `rgba(r, g, b, a)`. */
const withAlpha = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

export type StatusKey =
  | 'waiting'
  | 'claimed'
  | 'processing'
  | 'completed'
  | 'expired'
  | 'failed';

/**
 * Status hues are fixed, never taken from the network brand: Telecel red would
 * read as "failed" and AirtelTigo green as "completed".
 */
export const makeStatusColors = (c: Palette): Record<StatusKey, { fg: string; bg: string }> => ({
  waiting: { fg: c.warning, bg: c.warningMuted },
  claimed: { fg: c.info, bg: c.infoMuted },
  processing: { fg: c.info, bg: c.infoMuted },
  completed: { fg: c.success, bg: c.successMuted },
  expired: { fg: c.textMuted, bg: c.backgroundSecondary },
  failed: { fg: c.error, bg: c.errorMuted },
});

export const makeShadows = (scheme: 'light' | 'dark') => ({
  /** Resting card elevation: barely there in light mode, absent in dark. */
  card: {
    shadowColor: '#0B0D12',
    shadowOpacity: scheme === 'dark' ? 0 : 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: scheme === 'dark' ? 0 : 1,
  },
  /** Floating layers: sheets, the selected segment, slider thumb. */
  raised: {
    shadowColor: '#000000',
    shadowOpacity: scheme === 'dark' ? 0.4 : 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});

/** Creates a telco-specific palette by overriding brand colors. */
export const makeTelcoPalette = (
  base: Palette,
  telco: TelcoSupport,
  scheme: 'light' | 'dark' = 'light',
): Palette => {
  const tc = TELCO_COLORS[telco];
  return {
    ...base,
    primary: tc.primary,
    onPrimary: tc.onPrimary,
    primaryDark: tc.primaryDark,
    // Brand tints are kept faint on dark surfaces so they never glow.
    primaryMuted: scheme === 'dark' ? withAlpha(tc.primary, 0.1) : tc.primaryMuted,
    primaryFaint: scheme === 'dark' ? withAlpha(tc.primary, 0.05) : tc.primaryFaint,
    // Yellow text needs darkening on white; on dark surfaces the fill colour
    // itself is readable. Red and green read on both.
    accent: telco === 'MTN' && scheme === 'dark' ? tc.primary : tc.accent,
  };
};
