/**
 * MED-RESCUE Design System - Color Tokens
 *
 * Designed specifically for high-stress medical emergencies, clinical clarity,
 * and high accessibility contrast (WCAG 2.1 AA / AAA compliant).
 */

export const colors = {
  // Brand Primary: Deep authoritative Navy (Trust, stability, professional healthcare)
  brand: {
    primary: '#0A2540',
    primaryDark: '#061727',
    primaryLight: '#183B5E',
    surface: '#F0F4F8',
    contrastText: '#FFFFFF',
  },

  // Emergency Alert Red: Strictly reserved for life-safety, urgent SOS, and critical triage (ESI-1 / ESI-2)
  emergency: {
    base: '#FF2A55',       // High-visibility SOS neon red (First Response 911 spec)
    dark: '#9A0007',       // Pressed / deep contrast state
    light: '#FF6659',      // Subtle glow / outline
    surface: '#FEE2E2',    // Light alert background tint
    border: '#EF4444',     // High-visibility border
    glow: 'rgba(255, 42, 85, 0.35)', // Concentric neon pulsating glow
    contrastText: '#FFFFFF',
  },

  // First Response 911 Console Dark Theme Tokens
  console: {
    background: '#080D1A',
    card: '#0E1726',
    cardBorder: '#1E293B',
    primary: '#FF2A55',
    primaryGlow: 'rgba(255, 42, 85, 0.35)',
    cyan: '#00E5FF',
    emerald: '#10B981',
    amber: '#F59E0B',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
  },

  // Action & Positive: Medical Teal / Green (Affirmative actions, verified status, active duty)
  action: {
    primary: '#0D9488',    // Clinical Teal
    dark: '#0F766E',       // Pressed state
    light: '#14B8A6',      // Focus ring
    surface: '#CCFBF1',    // Success / positive background tint
    contrastText: '#FFFFFF',
  },

  // Priority Triage Indicator Colors (Standardized Emergency Severity Index: ESI 1 to 5)
  triage: {
    esi1Resuscitation: '#B71C1C',  // Dark Crimson (Immediate life threat)
    esi2Emergent: '#C2410C',       // High-alert Orange/Red (Emergent, <15 min)
    esi3Urgent: '#D97706',         // Warning Amber (Urgent, multiple resources)
    esi4LessUrgent: '#2563EB',     // Blue (Less urgent, 1 resource)
    esi5NonUrgent: '#059669',      // Medical Green (Non-urgent clinic visit)
  },

  // Neutral Scales (Optimized for outdoor Mediterranean sunlight contrast and dark mode)
  neutral: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#020617',
  },

  // Semantic Feedback & System States
  status: {
    success: '#059669',
    successSurface: '#ECFDF5',
    warning: '#D97706',
    warningSurface: '#FFFBEB',
    error: '#DC2626',
    errorSurface: '#FEF2F2',
    info: '#0284C7',
    infoSurface: '#F0F9FF',
    offline: '#64748B',
    offlineSurface: '#F1F5F9',
  },

  // Surface & Layout Backgrounds (Light & Dark themes)
  surface: {
    background: '#F8FAFC',
    card: '#FFFFFF',
    modal: '#FFFFFF',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    divider: '#E2E8F0',
    overlay: 'rgba(10, 37, 64, 0.75)', // Deep navy translucent overlay
  },

  // Text Contrast Tokens
  text: {
    primary: '#0F172A',     // WCAG AAA on background (15.8:1)
    secondary: '#475569',   // WCAG AA on background (7.2:1)
    tertiary: '#64748B',    // Supportive metadata (4.6:1)
    inverse: '#FFFFFF',     // For dark / primary surfaces
    emergency: '#D32F2F',   // For urgent textual warnings
    disabled: '#94A3B8',
  },
} as const;

export type ColorTokens = typeof colors;
