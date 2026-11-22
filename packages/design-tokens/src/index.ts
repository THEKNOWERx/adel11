/**
 * MED-RESCUE Design Tokens
 * Master Export for Mobile Apps (Citizen & Responder) and Web Admin Dashboard.
 */

export * from './colors.ts';
export * from './typography.ts';
export * from './spacing.ts';
export * from './touchTargets.ts';
export * from './radii.ts';
export * from './elevation.ts';
export * from './accessibility.ts';
export * from './components.ts';

import { colors } from './colors.ts';
import { typography } from './typography.ts';
import { spacing, layout } from './spacing.ts';
import { touchTargets } from './touchTargets.ts';
import { radii } from './radii.ts';
import { elevation } from './elevation.ts';
import { accessibility } from './accessibility.ts';
import { componentTokens } from './components.ts';

export const designTokens = {
  colors,
  typography,
  spacing,
  layout,
  navigation: {
    bottomBarHeight: 64,
  },
  touchTargets,
  radii,
  elevation,
  accessibility,
  components: componentTokens,
} as const;

export default designTokens;
