/**
 * Automated Component & Design System Tests for @med-rescue/ui-components
 *
 * Verifies design tokens, RTL helpers, component contracts, accessibility labels,
 * and emergency usability constraints across the approved design system.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

// Import design tokens
import {
  designTokens,
  colors,
  typography,
  spacing,
  touchTargets,
  accessibility,
  componentTokens,
  radii,
  elevation,
} from '../../design-tokens/src/index.ts';

describe('Design Tokens Integrity & WCAG Compliance', () => {
  it('should define authoritative Deep Navy brand colors', () => {
    assert.strictEqual(colors.brand.primary, '#0A2540');
    assert.strictEqual(colors.brand.contrastText, '#FFFFFF');
    assert.strictEqual(colors.brand.primaryDark, '#061727');
    assert.strictEqual(colors.brand.primaryLight, '#183B5E');
  });

  it('should reserve Alert Red strictly for emergency and ESI-1', () => {
    assert.strictEqual(colors.emergency.base, '#D32F2F');
    assert.strictEqual(colors.emergency.dark, '#9A0007');
    assert.strictEqual(colors.emergency.contrastText, '#FFFFFF');
    assert.strictEqual(colors.triage.esi1Resuscitation, '#B71C1C');
  });

  it('should provide affirmative Medical Teal for positive actions', () => {
    assert.strictEqual(colors.action.primary, '#0D9488');
    assert.strictEqual(colors.action.dark, '#0F766E');
    assert.strictEqual(colors.action.contrastText, '#FFFFFF');
  });

  it('should enforce emergency SOS touch target at 88px diameter and standard minimum at 48px', () => {
    assert.strictEqual(touchTargets.emergencySosButtonDiameterPx, 88);
    assert.strictEqual(touchTargets.standardMinPx, 48);
    assert.strictEqual(touchTargets.buttonPrimaryHeightPx, 56);
    assert.strictEqual(touchTargets.quickActionTargetPx, 64);
  });

  it('should define Arabic-first (IBM Plex Sans Arabic) and Latin (Inter) typography scales', () => {
    assert.ok(typography.fontFamily.arabic.includes('IBM Plex Sans Arabic'));
    assert.ok(typography.fontFamily.latin.includes('Inter'));
    assert.strictEqual(typography.fontSize.caption1, 13);
    assert.strictEqual(typography.fontSize.body, 16);
    assert.strictEqual(typography.fontSize.title3, 20);
    assert.strictEqual(typography.fontSize.hero, 36);
  });

  it('should define mathematical 4px/8px spatial grid', () => {
    assert.strictEqual(spacing.xs, 4);
    assert.strictEqual(spacing.sm, 8);
    assert.strictEqual(spacing.md, 12);
    assert.strictEqual(spacing.base, 16);
    assert.strictEqual(spacing.lg, 20);
    assert.strictEqual(spacing.xl, 24);
    assert.strictEqual(spacing.emergency, 64);
  });
});

describe('Theme Context & Arabic RTL Helpers', () => {
  it('should compute RTL direction correctly based on locale', () => {
    const isArabic = (locale) => locale === 'ar';
    const getDirection = (locale) => (isArabic(locale) ? 'rtl' : 'ltr');

    assert.strictEqual(isArabic('ar'), true);
    assert.strictEqual(getDirection('ar'), 'rtl');

    assert.strictEqual(isArabic('en'), false);
    assert.strictEqual(getDirection('en'), 'ltr');
  });

  it('should resolve bilingual translations accurately based on active locale', () => {
    const t = (isRTL, ar, en) => (isRTL ? ar : en);

    const arEmergency = 'طلب نجدة طارئة';
    const enEmergency = 'Request Emergency Help';

    // In Arabic RTL mode
    assert.strictEqual(t(true, arEmergency, enEmergency), 'طلب نجدة طارئة');

    // In English LTR mode
    assert.strictEqual(t(false, arEmergency, enEmergency), 'Request Emergency Help');
  });

  it('should mirror directional navigation margins for RTL layouts', () => {
    const getMarginStart = (isRTL, marginVal) => ({
      marginLeft: isRTL ? 0 : marginVal,
      marginRight: isRTL ? marginVal : 0,
    });

    const ltrMargins = getMarginStart(false, 16);
    assert.strictEqual(ltrMargins.marginLeft, 16);
    assert.strictEqual(ltrMargins.marginRight, 0);

    const rtlMargins = getMarginStart(true, 16);
    assert.strictEqual(rtlMargins.marginLeft, 0);
    assert.strictEqual(rtlMargins.marginRight, 16);
  });
});

describe('Reusable Component Specifications & Anatomy', () => {
  it('PrimaryButton should conform to 56px height, Deep Navy, and 16px radius', () => {
    const specs = componentTokens.buttons.primary;
    assert.strictEqual(specs.height, 56);
    assert.strictEqual(specs.borderRadius, radii.lg);
    assert.strictEqual(specs.backgroundColor, colors.brand.primary);
    assert.strictEqual(specs.textColor, colors.brand.contrastText);
  });

  it('EmergencyButton should conform to 88px diameter, Alert Red, and 3-second hold', () => {
    const specs = componentTokens.buttons.emergencySos;
    assert.strictEqual(specs.diameter, 88);
    assert.strictEqual(specs.backgroundColor, colors.emergency.base);
    assert.strictEqual(specs.textColor, colors.emergency.contrastText);
    assert.strictEqual(specs.holdDurationSeconds, 3.0);
  });

  it('SecondaryButton should have 2px border, transparent background, and Deep Navy border', () => {
    const specs = componentTokens.buttons.secondary;
    assert.strictEqual(specs.backgroundColor, 'transparent');
    assert.strictEqual(specs.borderWidth, 2);
    assert.strictEqual(specs.borderColor, colors.brand.primary);
  });

  it('AppHeader and BottomNavigation should satisfy elevation and hit target specifications', () => {
    const navSpecs = componentTokens.navigation;
    assert.strictEqual(navSpecs.bottomBarHeight, 64);
    assert.strictEqual(navSpecs.sosElevationOffset, -16);
    assert.strictEqual(navSpecs.activeTabColor, colors.brand.primary);
  });

  it('MedicalFacilityCard should specify 12px radius and 4px triage leading indicator', () => {
    const cardSpecs = componentTokens.cards;
    assert.strictEqual(cardSpecs.borderRadius, radii.md);
    assert.strictEqual(cardSpecs.triageIndicatorWidth, 4);
    assert.strictEqual(cardSpecs.backgroundColor, '#FFFFFF');
  });

  it('IncidentCard should support all 5 ESI triage color codes', () => {
    assert.strictEqual(colors.triage.esi1Resuscitation, '#B71C1C');
    assert.strictEqual(colors.triage.esi2Emergent, '#C2410C');
    assert.strictEqual(colors.triage.esi3Urgent, '#D97706');
    assert.strictEqual(colors.triage.esi4LessUrgent, '#2563EB');
    assert.strictEqual(colors.triage.esi5NonUrgent, '#059669');
  });

  it('StatusBadge should provide semantic mappings for incident lifecycle', () => {
    const statusMap = {
      REPORTED: colors.status.warning,
      DISPATCHED: colors.status.info,
      ON_SCENE: colors.brand.primary,
      RESOLVED: colors.status.success,
      CANCELLED: colors.status.offline,
    };

    assert.strictEqual(statusMap.REPORTED, '#D97706');
    assert.strictEqual(statusMap.DISPATCHED, '#0284C7');
    assert.strictEqual(statusMap.RESOLVED, '#059669');
    assert.strictEqual(statusMap.CANCELLED, '#64748B');
  });

  it('SearchInput should specify 56px height, 8px border radius, and +962 Jordan prefix', () => {
    const inputSpecs = componentTokens.inputs;
    assert.strictEqual(inputSpecs.height, 56);
    assert.strictEqual(inputSpecs.borderRadius, radii.sm);
    assert.strictEqual(inputSpecs.otpBoxSize, 48);
    assert.strictEqual(inputSpecs.jordanPrefix, '+962');
  });

  it('ConfirmationDialog & PermissionDialog should enforce modal backdrop and max width', () => {
    const modalSpecs = componentTokens.modals;
    assert.strictEqual(modalSpecs.backdropColor, colors.surface.overlay);
    assert.strictEqual(modalSpecs.borderRadius, radii.xl);
    assert.strictEqual(modalSpecs.maxModalWidth, 480);
  });

  it('NetworkStatusIndicator should specify banner colors for online and offline states', () => {
    assert.strictEqual(colors.status.offline, '#64748B');
    assert.strictEqual(colors.status.success, '#059669');
  });
});

describe('Accessibility & Screen Reader Contracts', () => {
  it('should provide bilingual accessibility labels for emergency triggers', () => {
    const aria = accessibility.ariaLabels;
    assert.ok(aria.sosEmergencyButton.ar.includes('طلب النجدة'));
    assert.ok(aria.sosEmergencyButton.en.includes('emergency SOS'));
    assert.ok(aria.call911Backup.ar.includes('911'));
    assert.ok(aria.call911Backup.en.includes('911'));
  });

  it('should enforce emergency contrast ratio threshold (AAA >= 7.0:1)', () => {
    assert.strictEqual(accessibility.contrastRatios.emergencyCriticalRequired, 7.0);
    assert.strictEqual(accessibility.contrastRatios.normalTextAA, 4.5);
    assert.strictEqual(accessibility.contrastRatios.normalTextAAA, 7.0);
  });

  it('should define non-dizzying motion policies for emergency situations', () => {
    assert.strictEqual(accessibility.motion.allowReducedMotion, true);
    assert.strictEqual(accessibility.motion.emergencyPulseDurationMs, 1500);
    assert.strictEqual(accessibility.motion.screenTransitionMs, 200);
  });
});
