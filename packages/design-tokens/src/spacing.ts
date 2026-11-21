/**
 * MED-RESCUE Design System - Spacing and Layout Grid
 *
 * 4pt/8pt harmonic spatial grid designed for touch ergonomics and responsive layout scaling.
 */

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,     // Default screen gutter and card padding
  lg: 20,
  xl: 24,       // Section spacing
  xxl: 32,      // Major component separation
  xxxl: 48,     // Hero & layout separation
  emergency: 64, // Generous breathing room around the primary SOS trigger
} as const;

export const layout = {
  screenPaddingMobile: 16,
  screenPaddingTablet: 24,
  screenPaddingDesktop: 32,
  maxContentWidth: 1280,
  headerHeightMobile: 56,
  headerHeightDesktop: 64,
  bottomBarHeightMobile: 64,
} as const;

export type SpacingTokens = typeof spacing;
