/**
 * MED-RESCUE Design System - Component Style Tokens & Specs
 *
 * Defines visual styles, geometry, and layout parameters for all reusable UI components.
 */

import { colors } from './colors.ts';
import { radii } from './radii.ts';
import { spacing } from './spacing.ts';
import { touchTargets } from './touchTargets.ts';

export const componentTokens = {
  // 1. BUTTONS
  buttons: {
    emergencySos: {
      diameter: touchTargets.emergencySosButtonDiameterPx,
      backgroundColor: colors.emergency.base,
      pressedBackgroundColor: colors.emergency.dark,
      textColor: colors.emergency.contrastText,
      borderRadius: radii.full,
      fontSize: 36,
      fontWeight: '800' as const,
      haloWidth: 6,
      haloColor: 'rgba(211, 47, 47, 0.3)',
      holdDurationSeconds: 3.0,
    },
    primary: {
      height: touchTargets.buttonPrimaryHeightPx,
      backgroundColor: colors.brand.primary,
      pressedBackgroundColor: colors.brand.primaryLight,
      textColor: colors.brand.contrastText,
      borderRadius: radii.lg,
      fontSize: 18,
      fontWeight: '600' as const,
      paddingHorizontal: spacing.xl,
    },
    actionPositive: {
      height: touchTargets.buttonPrimaryHeightPx,
      backgroundColor: colors.action.primary,
      pressedBackgroundColor: colors.action.dark,
      textColor: colors.action.contrastText,
      borderRadius: radii.lg,
      fontSize: 18,
      fontWeight: '600' as const,
      paddingHorizontal: spacing.xl,
    },
    secondary: {
      height: touchTargets.buttonPrimaryHeightPx,
      backgroundColor: 'transparent',
      borderColor: colors.brand.primary,
      borderWidth: 2,
      textColor: colors.brand.primary,
      borderRadius: radii.lg,
      fontSize: 18,
      fontWeight: '600' as const,
      paddingHorizontal: spacing.xl,
    },
    destructive: {
      height: touchTargets.buttonPrimaryHeightPx,
      backgroundColor: colors.emergency.surface,
      borderColor: colors.emergency.border,
      borderWidth: 1.5,
      textColor: colors.emergency.base,
      borderRadius: radii.lg,
      fontSize: 16,
      fontWeight: '600' as const,
      paddingHorizontal: spacing.base,
    },
    ghost: {
      height: touchTargets.standardMinPx,
      backgroundColor: 'transparent',
      textColor: colors.text.secondary,
      borderRadius: radii.md,
      fontSize: 14,
      fontWeight: '500' as const,
      paddingHorizontal: spacing.md,
    },
  },

  // 2. INPUTS
  inputs: {
    height: touchTargets.buttonPrimaryHeightPx,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.neutral[300],
    focusBorderColor: colors.action.primary,
    errorBorderColor: colors.status.error,
    backgroundColor: colors.surface.card,
    textColor: colors.text.primary,
    placeholderColor: colors.text.tertiary,
    fontSize: 16,
    paddingHorizontal: spacing.base,
    otpBoxSize: 48,
    jordanPrefix: '+962',
  },

  // 3. CARDS
  cards: {
    borderRadius: radii.md,
    backgroundColor: colors.surface.card,
    borderColor: colors.surface.border,
    borderWidth: 1,
    padding: spacing.base,
    clinicalPadding: spacing.lg,
    triageIndicatorWidth: 4, // 4px colored leading edge stripe
  },

  // 4. NAVIGATION
  navigation: {
    bottomBarHeight: 64,
    backgroundColor: colors.surface.card,
    borderTopColor: colors.surface.border,
    borderTopWidth: 1,
    activeTabColor: colors.brand.primary,
    inactiveTabColor: colors.neutral[400],
    sosElevationOffset: -16, // Elevates the SOS button above the navigation bar
  },

  // 5. MODALS & SHEETS
  modals: {
    backdropColor: colors.surface.overlay,
    borderRadius: radii.xl,
    backgroundColor: colors.surface.card,
    padding: spacing.xl,
    maxModalWidth: 480,
  },

  // 6. FEEDBACK STATES
  feedback: {
    offlineBannerBackgroundColor: colors.neutral[900],
    offlineBannerTextColor: colors.neutral[50],
    errorBannerBackgroundColor: colors.status.errorSurface,
    errorBannerTextColor: colors.status.error,
    successBannerBackgroundColor: colors.status.successSurface,
    successBannerTextColor: colors.status.success,
  },
} as const;

export type ComponentTokens = typeof componentTokens;
