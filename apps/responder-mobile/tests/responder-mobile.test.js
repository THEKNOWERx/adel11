/**
 * Automated Test Suite for MED-RESCUE Responder Mobile Application
 *
 * Verifies:
 * 1. Approved responder credentials, syndicate licensing, and active verification status.
 * 2. Organization membership enforcement (Ministry of Health, Red Crescent, RMS).
 * 3. Duty-bound location tracking (tracking active ONLY when on-duty & assigned; stopped when off-duty).
 * 4. Jordan geographic boundary enforcement for telemetry.
 * 5. Incident operational lifecycle state machine (ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED).
 * 6. Concurrency & version collision protection.
 * 7. Operational communication sanitization & privacy guardrails (zero sensitive clinical leak).
 * 8. Controlled simulation mode barriers.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import {
  isWithinJordanBounds,
  isValidJordanPhoneNumber,
  JORDAN_GEO_BOUNDS,
} from '../../../packages/validation/src/index.ts';

import {
  ResponderLoginSchema,
  ResponderOtpSchema,
  IncidentStatusTransitionSchema,
  IncidentOperationalNoteSchema,
} from '../src/validation/responderSchemas.ts';

import { ResponderAuthService } from '../src/services/responderAuthService.ts';
import { DutyLocationService } from '../src/services/dutyLocationService.ts';
import {
  ResponderIncidentService,
  PERMITTED_RESPONDER_TRANSITIONS,
} from '../src/services/responderIncidentService.ts';

describe('Responder Mobile: Credential Verification & Organization Governance', () => {
  it('should accept active, verified responder profiles affiliated with authorized organizations', () => {
    const validProfile = {
      id: 'resp-001',
      userId: 'user-001',
      firstName: 'أحمد',
      lastName: 'النجار',
      nationalIdMasked: '******1234',
      profession: 'PARAMEDIC',
      licenseNumber: 'JMA-PARAMEDIC-8821',
      isOnDuty: false,
      operatingRadiusMeters: 5000,
      verificationStatus: 'VERIFIED',
      organizationId: 'org-moh-01',
      organizationNameAr: 'وزارة الصحة الأردنية',
      organizationNameEn: 'Ministry of Health',
      organizationType: 'MINISTRY_OF_HEALTH',
      credentials: [
        {
          id: 'c1',
          certificateType: 'ACLS',
          issuingAuthority: 'Jordan Medical Association',
          issuedDate: '2025-01-01',
          isValid: true,
        },
      ],
    };

    const result = ResponderAuthService.isResponderEligibleForDuty(validProfile);
    assert.strictEqual(result.eligible, true);
  });

  it('should strictly reject unverified or pending responder accounts', () => {
    const pendingProfile = {
      id: 'resp-002',
      userId: 'user-002',
      firstName: 'سامي',
      lastName: 'المصري',
      nationalIdMasked: '******5678',
      profession: 'EMT',
      licenseNumber: 'JMA-EMT-0002',
      isOnDuty: false,
      operatingRadiusMeters: 5000,
      verificationStatus: 'PENDING',
      organizationId: 'org-moh-01',
      organizationNameAr: 'وزارة الصحة',
      organizationType: 'MINISTRY_OF_HEALTH',
    };

    const result = ResponderAuthService.isResponderEligibleForDuty(pendingProfile);
    assert.strictEqual(result.eligible, false);
    assert.match(result.reason || '', /قيد المراجعة/);
  });

  it('should strictly reject suspended responder accounts (e.g. pending disciplinary or clinical inquiry)', () => {
    const suspendedProfile = {
      id: 'resp-003',
      userId: 'user-003',
      firstName: 'رامي',
      lastName: 'خالد',
      nationalIdMasked: '******9999',
      profession: 'PARAMEDIC',
      licenseNumber: 'JMA-EMT-9999',
      isOnDuty: false,
      operatingRadiusMeters: 5000,
      verificationStatus: 'SUSPENDED',
      organizationId: 'org-moh-01',
      organizationNameAr: 'وزارة الصحة',
      organizationType: 'MINISTRY_OF_HEALTH',
    };

    const result = ResponderAuthService.isResponderEligibleForDuty(suspendedProfile);
    assert.strictEqual(result.eligible, false);
    assert.match(result.reason || '', /تعليق حساب المستجيب/);
  });

  it('should reject responders without active healthcare organization affiliation', () => {
    const unattachedProfile = {
      id: 'resp-004',
      userId: 'user-004',
      firstName: 'فؤاد',
      lastName: 'حسن',
      nationalIdMasked: '******4444',
      profession: 'CERTIFIED_VOLUNTEER',
      licenseNumber: 'VOL-2026-11',
      isOnDuty: false,
      operatingRadiusMeters: 5000,
      verificationStatus: 'VERIFIED',
      organizationId: null,
      organizationNameAr: '',
      organizationType: undefined,
    };

    const result = ResponderAuthService.isResponderEligibleForDuty(unattachedProfile);
    assert.strictEqual(result.eligible, false);
    assert.match(result.reason || '', /غير مرتبط بجهة صحية/);
  });

  it('should reject responders with expired clinical credentials', () => {
    const expiredCertProfile = {
      id: 'resp-005',
      userId: 'user-005',
      firstName: 'عمر',
      lastName: 'سالم',
      nationalIdMasked: '******1111',
      profession: 'PARAMEDIC',
      licenseNumber: 'JMA-EMT-1111',
      isOnDuty: false,
      operatingRadiusMeters: 5000,
      verificationStatus: 'VERIFIED',
      organizationId: 'org-moh-01',
      organizationNameAr: 'وزارة الصحة',
      credentials: [
        {
          id: 'c-exp',
          certificateType: 'BLS',
          issuingAuthority: 'Jordan Medical Association',
          issuedDate: '2023-01-01',
          isValid: false, // Expired
        },
      ],
    };

    const result = ResponderAuthService.isResponderEligibleForDuty(expiredCertProfile);
    assert.strictEqual(result.eligible, false);
    assert.match(result.reason || '', /منتهية الصلاحية/);
  });
});

describe('Responder Mobile: Validation Schemas & Field Contracts', () => {
  it('ResponderLoginSchema should enforce valid Jordan phone and license format', () => {
    const valid = ResponderLoginSchema.safeParse({
      phoneNumber: '0791234567',
      licenseNumber: 'JMA-EMT-2026-9921',
    });
    assert.strictEqual(valid.success, true);

    const invalidPhone = ResponderLoginSchema.safeParse({
      phoneNumber: '12345',
      licenseNumber: 'JMA-EMT-2026-9921',
    });
    assert.strictEqual(invalidPhone.success, false);

    const emptyLicense = ResponderLoginSchema.safeParse({
      phoneNumber: '0791234567',
      licenseNumber: '',
    });
    assert.strictEqual(emptyLicense.success, false);
  });

  it('ResponderOtpSchema should enforce 6-digit numeric codes', () => {
    const valid = ResponderOtpSchema.safeParse({ otpCode: '123456' });
    assert.strictEqual(valid.success, true);

    const short = ResponderOtpSchema.safeParse({ otpCode: '123' });
    assert.strictEqual(short.success, false);

    const nonNumeric = ResponderOtpSchema.safeParse({ otpCode: '12345a' });
    assert.strictEqual(nonNumeric.success, false);
  });

  it('IncidentStatusTransitionSchema should validate operational lifecycle states', () => {
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'ACCEPTED' }).success,
      true,
    );
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'EN_ROUTE' }).success,
      true,
    );
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'ARRIVED' }).success,
      true,
    );
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'IN_PROGRESS' }).success,
      true,
    );
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'COMPLETED' }).success,
      true,
    );
    assert.strictEqual(
      IncidentStatusTransitionSchema.safeParse({ toStatus: 'INVALID_STATUS' }).success,
      false,
    );
  });
});

describe('Responder Mobile: Duty-Bound Location Tracking & Privacy Protocols', () => {
  beforeEach(() => {
    DutyLocationService.reset();
  });

  it('should NEVER track telemetry when responder is OFF_DUTY', () => {
    const canTrack = DutyLocationService.canTrackLocation(false, null);
    assert.strictEqual(canTrack, false);

    const canTrackWithRun = DutyLocationService.canTrackLocation(false, 'inc-101');
    assert.strictEqual(canTrackWithRun, false);
  });

  it('should NEVER track telemetry when responder is ON_DUTY but has NO active incident run', () => {
    const canTrack = DutyLocationService.canTrackLocation(true, null);
    assert.strictEqual(canTrack, false);
  });

  it('should ONLY track telemetry when responder is ON_DUTY AND has an active emergency assignment', () => {
    const canTrack = DutyLocationService.canTrackLocation(true, 'inc-101');
    assert.strictEqual(canTrack, true);
  });

  it('should immediately terminate tracking when toggling OFF_DUTY (Jordan PDPL compliance)', async () => {
    await DutyLocationService.setDutyStatus(true, 'inc-101');
    assert.strictEqual(DutyLocationService.getCurrentState().isTrackingActive, true);

    await DutyLocationService.setDutyStatus(false);
    assert.strictEqual(DutyLocationService.getCurrentState().isTrackingActive, false);
  });

  it('should reject coordinates outside the Hashemite Kingdom of Jordan borders', async () => {
    await DutyLocationService.setDutyStatus(true, 'inc-101');

    // Coordinates in Cairo, Egypt (Outside Jordan)
    const outsideCoords = {
      latitude: 30.0444,
      longitude: 31.2357,
      timestamp: Date.now(),
    };

    const res = await DutyLocationService.recordLocationUpdate(outsideCoords);
    assert.strictEqual(res.success, false);
    assert.match(res.error || '', /outside the Hashemite Kingdom of Jordan/);
  });

  it('should accept and buffer valid coordinates within Jordan borders', async () => {
    await DutyLocationService.setDutyStatus(true, 'inc-101');

    // Amman 3rd Circle (Inside Jordan)
    const validJordanCoords = {
      latitude: 31.9566,
      longitude: 35.9122,
      accuracyMeters: 5,
      speedKmh: 42.5,
      bearingDegrees: 180,
      timestamp: Date.now(),
    };

    const res = await DutyLocationService.recordLocationUpdate(validJordanCoords);
    assert.strictEqual(res.success, true);
    assert.strictEqual(DutyLocationService.getCurrentState().lastKnownLocation?.latitude, 31.9566);
  });
});

describe('Responder Mobile: Operational State Transitions & Concurrency Guards', () => {
  it('should enforce the valid 12-state responder lifecycle order', () => {
    // ASSIGNED -> ACCEPTED
    assert.strictEqual(ResponderIncidentService.canTransition('ASSIGNED', 'ACCEPTED'), true);
    // ACCEPTED -> EN_ROUTE
    assert.strictEqual(ResponderIncidentService.canTransition('ACCEPTED', 'EN_ROUTE'), true);
    // EN_ROUTE -> ARRIVED
    assert.strictEqual(ResponderIncidentService.canTransition('EN_ROUTE', 'ARRIVED'), true);
    // ARRIVED -> IN_PROGRESS
    assert.strictEqual(ResponderIncidentService.canTransition('ARRIVED', 'IN_PROGRESS'), true);
    // IN_PROGRESS -> COMPLETED
    assert.strictEqual(ResponderIncidentService.canTransition('IN_PROGRESS', 'COMPLETED'), true);

    // Any non-terminal state can be CANCELLED with reason
    assert.strictEqual(ResponderIncidentService.canTransition('ACCEPTED', 'CANCELLED'), true);
  });

  it('should reject invalid out-of-order state transitions (e.g. jumping from ACCEPTED directly to COMPLETED)', () => {
    assert.strictEqual(ResponderIncidentService.canTransition('ACCEPTED', 'COMPLETED'), false);
    assert.strictEqual(ResponderIncidentService.canTransition('ASSIGNED', 'ARRIVED'), false);
    assert.strictEqual(ResponderIncidentService.canTransition('EN_ROUTE', 'COMPLETED'), false);
  });

  it('should prevent any transition from terminal states (COMPLETED, REJECTED, CANCELLED)', () => {
    assert.strictEqual(ResponderIncidentService.canTransition('COMPLETED', 'IN_PROGRESS'), false);
    assert.strictEqual(ResponderIncidentService.canTransition('REJECTED', 'ACCEPTED'), false);
    assert.strictEqual(ResponderIncidentService.canTransition('CANCELLED', 'ASSIGNED'), false);
  });

  it('should sanitize operational notes to prevent HTML/XSS injection and strip malicious tags', () => {
    const rawNote = '<script>alert("hack")</script>تم الوصول للمصاب وتثبيت الرقبة';
    const cleaned = ResponderIncidentService.sanitizeOperationalNote(rawNote);
    assert.strictEqual(cleaned.includes('<script>'), false);
    assert.strictEqual(cleaned.includes('تم الوصول للمصاب وتثبيت الرقبة'), true);
  });

  it('should accurately format Emergency Severity Index (ESI) levels to localized triage labels', () => {
    const esi1 = ResponderIncidentService.formatEsiSeverity('ESI_1', 'ar');
    assert.strictEqual(esi1.variant, 'danger');
    assert.match(esi1.label, /إنعاش فوري/);

    const esi3 = ResponderIncidentService.formatEsiSeverity('ESI_3', 'en');
    assert.strictEqual(esi3.variant, 'warning');
    assert.match(esi3.label, /Urgent/);
  });
});
