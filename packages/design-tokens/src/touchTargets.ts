/**
 * MED-RESCUE Design System - Touch Targets & Hit Areas
 *
 * Essential for emergency ergonomics: in life-threatening stress, users exhibit
 * reduced fine motor control, rapid hand tremor, and tunnel vision.
 */

export const touchTargets = {
  /** WCAG 2.1 AAA minimum touch target: 48x48px */
  standardMinPx: 48,

  /** Comfortable primary button height */
  buttonPrimaryHeightPx: 56,

  /** Compact pill / badge touch target */
  compactMinPx: 40,

  /** Large Primary Emergency Trigger (SOS Button): 80px to 100px diameter */
  emergencySosButtonDiameterPx: 88,

  /** Secondary emergency quick actions (Call 911, First Aid) */
  quickActionTargetPx: 64,

  /** Minimum gap between adjacent interactive elements to prevent mis-taps */
  minimumInterTargetSpacingPx: 12,
} as const;

export type TouchTargetTokens = typeof touchTargets;
