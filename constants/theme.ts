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
 * One idea in two schemes: a cool white (or neutral dark) canvas, slate text,
 * and a single flat indigo for whatever the user can act on. Mobile-money
 * networks appear only as their own marks (TelcoBadge).
 *
 * `primary` is a fill colour. Where the brand colour sits on a surface as text
 * or an icon, use `accent`, which is tuned for contrast per scheme.
 *
 * Every surface is a flat fill: no gradients, glows or coloured shadows.
 */
export const lightColors = {
  background: '#FAFAFC',
  backgroundSecondary: '#EDEFF3',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F4F5F8',
  /** Raised control fill, e.g. the selected segment of a segmented control. */
  control: '#FFFFFF',
  /** The floating tab bar: nearly opaque, so content only ghosts through it. */
  glass: 'rgba(255, 255, 255, 0.94)',
  glassBorder: 'rgba(15, 18, 34, 0.10)',
  glassSelected: '#ECEBFC',

  primary: '#4F46E5',
  onPrimary: '#FFFFFF',
  primaryDark: '#4037C9',
  primaryMuted: '#ECEBFC',
  primaryFaint: '#F6F5FE',
  accent: '#4F46E5',

  /** Flat brand surface (balance card) with its own text tones. */
  ink: '#4F46E5',
  onInk: '#FFFFFF',
  onInkMuted: '#D9D7FB',
  inkLine: '#6A62EA',
  inkControl: '#6159E8',

  text: '#0B0D17',
  textSecondary: '#4B5068',
  textMuted: '#6A7085',

  success: '#17774A',
  successMuted: '#D8F5E2',
  error: '#C62F2B',
  errorMuted: '#FDE7E6',
  warning: '#7A5607',
  warningMuted: '#FFEFC2',
  info: '#4F46E5',
  infoMuted: '#ECEBFC',

  /** Small status dots next to a label, brighter than the text tones. */
  dotActive: '#2FB366',
  dotClaimed: '#4F46E5',
  dotClosed: '#EF5350',

  border: '#E4E6EA',
  borderStrong: '#CFD3DB',
  overlay: 'rgba(11, 13, 23, 0.44)',

  /** Flat fills for the envelope illustration. */
  envelopeBody: '#FFFFFF',
  envelopeFlap: '#ECEBFC',
  envelopeOutline: '#B9B5F4',
};

export type Palette = typeof lightColors;

/**
 * Dark mode is deliberately plain: true neutral greys, one card tone on one
 * background and hairline borders. Stacking many near-black shades or glowing
 * tints reads as a gradient, so neither is used.
 */
export const darkColors: Palette = {
  background: '#101114',
  backgroundSecondary: '#26272C',
  surface: '#1A1B1F',
  surfaceElevated: '#1F2024',
  surfaceMuted: '#212226',
  control: '#3A3B42',
  glass: 'rgba(32, 33, 38, 0.95)',
  glassBorder: 'rgba(255, 255, 255, 0.10)',
  glassSelected: '#34343F',

  primary: '#5B53EC',
  onPrimary: '#FFFFFF',
  primaryDark: '#4C44D6',
  primaryMuted: '#2A2944',
  primaryFaint: '#1F1F2C',
  accent: '#ABA7FF',

  ink: '#4F46E5',
  onInk: '#FFFFFF',
  onInkMuted: '#D9D7FB',
  inkLine: '#6A62EA',
  inkControl: '#6159E8',

  text: '#F3F4F6',
  textSecondary: '#B3B6C0',
  textMuted: '#8D919E',

  success: '#5FCF95',
  successMuted: '#17352A',
  error: '#F58580',
  errorMuted: '#3B2022',
  warning: '#EBBE5A',
  warningMuted: '#3A3019',
  info: '#ABA7FF',
  infoMuted: '#2A2944',

  dotActive: '#3FC57B',
  dotClaimed: '#8781FF',
  dotClosed: '#F0625E',

  border: '#2A2B31',
  borderStrong: '#3D3F47',
  overlay: 'rgba(0, 0, 0, 0.62)',

  envelopeBody: '#26272C',
  envelopeFlap: '#2F2F45',
  envelopeOutline: '#58559A',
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
 * read as "failed" and AirtelTigo green as "completed". A claimed envelope is
 * finished business, so it goes quiet; live ones carry the colour.
 */
export const makeStatusColors = (
  c: Palette,
): Record<StatusKey, { fg: string; bg: string; dot: string }> => ({
  waiting: { fg: c.success, bg: c.successMuted, dot: c.dotActive },
  claimed: { fg: c.warning, bg: c.warningMuted, dot: c.warning },
  processing: { fg: c.warning, bg: c.warningMuted, dot: c.warning },
  completed: { fg: c.textSecondary, bg: c.backgroundSecondary, dot: c.dotClaimed },
  expired: { fg: c.error, bg: c.errorMuted, dot: c.dotClosed },
  failed: { fg: c.error, bg: c.errorMuted, dot: c.dotClosed },
});

export const makeShadows = (scheme: 'light' | 'dark') => ({
  /** Resting card elevation: barely there in light mode, absent in dark. */
  card: {
    shadowColor: '#0B0D17',
    shadowOpacity: scheme === 'dark' ? 0 : 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: scheme === 'dark' ? 0 : 1,
  },
  /** Floating layers: sheets and the tab bar. */
  raised: {
    shadowColor: '#0B0D17',
    shadowOpacity: scheme === 'dark' ? 0.4 : 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});
