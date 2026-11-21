/**
 * MED-RESCUE Design System - Corner Radii
 */

export const radii = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,       // Standard cards and interactive containers
  lg: 16,       // Primary buttons, elevated sheets
  xl: 24,       // Modals, action bottom sheets
  full: 9999,   // Pills, badges, round SOS buttons
} as const;

export type RadiiTokens = typeof radii;
