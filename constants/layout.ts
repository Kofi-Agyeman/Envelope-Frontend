export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 22,
  pill: 999,
} as const;

export const duration = {
  fast: 140,
  base: 220,
  slow: 380,
  deliberate: 620,
} as const;

export const layout = {
  screenPadding: 22,
  /** Height of the floating tab bar capsule. */
  tabBarHeight: 60,
  minTouchTarget: 44,
  /** Readable column width on tablets and the web. */
  maxContentWidth: 560,
  /** Narrower column for single-purpose forms (sign in, reset password). */
  maxFormWidth: 440,
  /** Space kept under scroll content so the last row clears the tab bar. */
  tabBarClearance: 104,
} as const;
