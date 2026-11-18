/**
 * MED-RESCUE Design Tokens
 * Standardized color palettes, typography, spacing, and accessibility metrics
 * designed for medical clarity, high-stress visual cognition, and Arabic (RTL) support.
 */

export const colors = {
  // Emergency Critical Indicators (WCAG AAA compliant on light & dark)
  emergency: {
    primary: '#D32F2F',      // Alert Red
    dark: '#9A0007',
    light: '#FF6659',
    contrastText: '#FFFFFF',
  },
  // Medical Primary Brand
  medical: {
    primary: '#006699',      // Jordanian Healthcare Blue
    dark: '#003B64',
    light: '#3385AD',
    contrastText: '#FFFFFF',
  },
  // Priority Level Indicators
  priority: {
    critical: '#B71C1C',     // Life-threatening
    urgent: '#E65100',       // Severe
    standard: '#F57F17',     // Moderate
    nonUrgent: '#1B5E20',    // Minor / Clinic
  },
  // Neutrals and Surfaces
  surface: {
    backgroundLight: '#F8FAFC',
    backgroundDark: '#0F172A',
    cardLight: '#FFFFFF',
    cardDark: '#1E293B',
    borderLight: '#E2E8F0',
    borderDark: '#334155',
  },
  // Accessibility & Status
  status: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const touchTargets = {
  /** Minimum touch target size for standard mobile UI elements (WCAG AA: 44px, recommended 48px) */
  standardMinPx: 48,
  /** Emergency trigger button touch target (designed for trembling hands or high stress) */
  emergencyLargePx: 72,
} as const;

export const typography = {
  fontFamily: {
    latin: 'Inter, system-ui, -apple-system, sans-serif',
    arabic: 'IBM Plex Sans Arabic, Tahoma, Arial, sans-serif',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    heading2: 24,
    heading1: 30,
    emergencyHero: 36,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const direction = {
  ar: 'rtl' as const,
  en: 'ltr' as const,
};
