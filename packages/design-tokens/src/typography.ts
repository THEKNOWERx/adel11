/**
 * MED-RESCUE Design System - Typography Tokens
 *
 * Arabic-first typographic scale.
 * Arabic font: IBM Plex Sans Arabic (optimized for legibility in emergency & clinical situations).
 * Latin font: Inter (neutral, clear legibility across digital interfaces).
 */

export const typography = {
  fontFamily: {
    arabic: "'IBM Plex Sans Arabic', 'Noto Sans Arabic', Tahoma, system-ui, sans-serif",
    latin: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    monospace: "'JetBrains Mono', 'Fira Code', monospace",
  },

  fontSize: {
    // Micro labels, timestamps, badge metadata
    caption2: 11,
    caption1: 13,
    // Body & interaction defaults
    subhead: 14,
    body: 16,
    callout: 18,
    // Headings & card titles
    title3: 20,
    title2: 24,
    title1: 28,
    // High-impact hero & emergency countdowns
    hero: 36,
    emergencyHero: 44,
  },

  fontWeight: {
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
    heavy: '800',
  },

  lineHeight: {
    // Arabic script requires slightly more breathing room (+15-20%) to prevent diacritic clipping
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.65,
    loose: 1.8,
  },

  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
  },

  // Predefined Typographic Compositions
  presets: {
    emergencyCallout: {
      fontSize: 36,
      lineHeight: 1.25,
      fontWeight: '800',
      fontFamilyArabic: "'IBM Plex Sans Arabic', sans-serif",
      fontFamilyLatin: "'Inter', sans-serif",
    },
    h1: {
      fontSize: 28,
      lineHeight: 1.3,
      fontWeight: '700',
    },
    h2: {
      fontSize: 24,
      lineHeight: 1.35,
      fontWeight: '600',
    },
    h3: {
      fontSize: 20,
      lineHeight: 1.4,
      fontWeight: '600',
    },
    bodyLarge: {
      fontSize: 18,
      lineHeight: 1.5,
      fontWeight: '400',
    },
    bodyMedium: {
      fontSize: 16,
      lineHeight: 1.5,
      fontWeight: '400',
    },
    bodyBold: {
      fontSize: 16,
      lineHeight: 1.5,
      fontWeight: '600',
    },
    caption: {
      fontSize: 13,
      lineHeight: 1.4,
      fontWeight: '400',
    },
  },
} as const;

export type TypographyTokens = typeof typography;
