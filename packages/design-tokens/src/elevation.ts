/**
 * MED-RESCUE Design System - Elevation & Shadows
 *
 * Configured with dual subtle box-shadows and 1px crisp borders for outdoor legibility.
 */

export const elevation = {
  level0: 'none',
  level1: '0 1px 3px 0 rgba(10, 37, 64, 0.08), 0 1px 2px -1px rgba(10, 37, 64, 0.04)',
  level2: '0 4px 6px -1px rgba(10, 37, 64, 0.1), 0 2px 4px -2px rgba(10, 37, 64, 0.05)',
  level3: '0 10px 15px -3px rgba(10, 37, 64, 0.12), 0 4px 6px -4px rgba(10, 37, 64, 0.06)',
  level4: '0 20px 25px -5px rgba(10, 37, 64, 0.15), 0 8px 10px -6px rgba(10, 37, 64, 0.08)',

  // Special emergency elevation with gentle red halo (non-distracting)
  emergencyGlow: '0 0 0 4px rgba(211, 47, 47, 0.25), 0 8px 24px 0 rgba(211, 47, 47, 0.35)',

  // Focus ring for accessibility navigation
  focusRing: '0 0 0 3px rgba(13, 148, 136, 0.45)',
} as const;

export type ElevationTokens = typeof elevation;
