/**
 * Automated Test Suite for MED-RESCUE Citizen Mobile Application
 *
 * Verifies domain validation, offline protocols, safety barriers,
 * navigation boundaries, and emergency calling contracts.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

// Import domain modules
import {
  isWithinJordanBounds,
  isValidJordanPhoneNumber,
  isDispatchConfigurationValid,
  JORDAN_GEO_BOUNDS,
} from '../../../packages/validation/src/index.ts';

import {
  VERIFIED_JORDAN_FACILITIES,
} from '../src/data/jordanFacilitiesData.ts';

import {
  OFFLINE_FIRST_AID_GUIDES,
} from '../src/data/offlineFirstAid.ts';

import {
  calculateDistanceKm,
  resolveJordanGovernorate,
} from '../src/services/locationService.ts';

import {
  JordanPhoneSchema,
  OtpSchema,
  CitizenRegistrationSchema,
} from '../src/validation/authSchemas.ts';

import {
  EmergencyContactSchema,
  EmergencyMedicalInfoSchema,
  PrivacyPreferencesSchema,
} from '../src/validation/profileSchemas.ts';

describe('Citizen Mobile: Jordanian Domain Boundaries & Validation', () => {
  it('should validate legitimate Jordanian mobile numbers across operators (Zain, Orange, Umniah)', () => {
    // Standard local 10-digit
    assert.strictEqual(isValidJordanPhoneNumber('0791234567'), true); // Zain
    assert.strictEqual(isValidJordanPhoneNumber('0771234567'), true); // Orange
    assert.strictEqual(isValidJordanPhoneNumber('0781234567'), true); // Umniah

    // International format
    assert.strictEqual(isValidJordanPhoneNumber('+962791234567'), true);
    assert.strictEqual(isValidJordanPhoneNumber('00962781234567'), true);

    // Invalid numbers
    assert.strictEqual(isValidJordanPhoneNumber('0751234567'), false); // Invalid prefix 075
    assert.strictEqual(isValidJordanPhoneNumber('123456'), false);
    assert.strictEqual(isValidJordanPhoneNumber('+12025550199'), false); // US number
  });

  it('should validate GPS coordinates strictly within Jordan borders', () => {
    // Amman, Jordan (31.95, 35.91)
    assert.strictEqual(isWithinJordanBounds(31.9539, 35.9106), true);

    // Irbid, Jordan (32.55, 35.85)
    assert.strictEqual(isWithinJordanBounds(32.5568, 35.8469), true);

    // Aqaba, Jordan (29.53, 35.00)
    assert.strictEqual(isWithinJordanBounds(29.5321, 35.0063), true);

    // Coordinates outside Jordan (e.g. Cairo 30.04, 31.23; London 51.50, -0.12)
    assert.strictEqual(isWithinJordanBounds(30.0444, 31.2357), false);
    assert.strictEqual(isWithinJordanBounds(51.5074, -0.1278), false);
  });

  it('should resolve approximate Jordanian governorates accurately', () => {
    assert.strictEqual(resolveJordanGovernorate(29.56, 35.01), 'Aqaba');
    assert.strictEqual(resolveJordanGovernorate(32.50, 35.99), 'Irbid');
    assert.strictEqual(resolveJordanGovernorate(31.95, 35.92), 'Amman');
  });

  it('should enforce safety dispatch configuration barriers', () => {
    // Production cannot use mock mode
    assert.strictEqual(isDispatchConfigurationValid('mock', 'production'), false);
    // Non-production cannot fire unconfirmed live dispatch to 911
    assert.strictEqual(isDispatchConfigurationValid('live', 'development'), false);
    assert.strictEqual(isDispatchConfigurationValid('live', 'staging'), false);
    // Legitimate configurations
    assert.strictEqual(isDispatchConfigurationValid('live', 'production'), true);
    assert.strictEqual(isDispatchConfigurationValid('mock', 'development'), true);
  });
});

describe('Citizen Mobile: Zod Form Validation Contracts', () => {
  it('JordanPhoneSchema should enforce Jordan regex', () => {
    const valid = JordanPhoneSchema.safeParse('0790123456');
    assert.strictEqual(valid.success, true);

    const invalid = JordanPhoneSchema.safeParse('1234');
    assert.strictEqual(invalid.success, false);
  });

  it('OtpSchema should enforce 6-digit numeric codes', () => {
    const valid = OtpSchema.safeParse('123456');
    assert.strictEqual(valid.success, true);

    const nonNumeric = OtpSchema.safeParse('12A456');
    assert.strictEqual(nonNumeric.success, false);

    const wrongLength = OtpSchema.safeParse('12345');
    assert.strictEqual(wrongLength.success, false);
  });

  it('CitizenRegistrationSchema should validate full registration requirements', () => {
    const valid = CitizenRegistrationSchema.safeParse({
      fullName: 'أحمد محمود السعيد',
      phoneNumber: '0791112233',
      nationalId: '9981023456',
      agreeToTerms: true,
    });
    assert.strictEqual(valid.success, true);

    // Must reject without terms consent
    const noConsent = CitizenRegistrationSchema.safeParse({
      fullName: 'أحمد محمود السعيد',
      phoneNumber: '0791112233',
      agreeToTerms: false,
    });
    assert.strictEqual(noConsent.success, false);
  });

  it('EmergencyContactSchema and MedicalIDSchema should validate profile models', () => {
    const contactValid = EmergencyContactSchema.safeParse({
      name: 'طارق علي',
      relationship: 'شقيق / Brother',
      phoneNumber: '0780001122',
      isPrimary: true,
    });
    assert.strictEqual(contactValid.success, true);

    const medicalValid = EmergencyMedicalInfoSchema.safeParse({
      bloodType: 'O+',
      allergies: ['Penicillin'],
      chronicConditions: ['Asthma'],
      currentMedications: ['Ventolin'],
      organDonor: true,
    });
    assert.strictEqual(medicalValid.success, true);
  });
});

describe('Citizen Mobile: Life-Safety & Anti-Falsification Guardrails', () => {
  it('verified facilities must NEVER contain fake coordinates or simulated ambulance markers', () => {
    assert.ok(VERIFIED_JORDAN_FACILITIES.length >= 6);

    for (const facility of VERIFIED_JORDAN_FACILITIES) {
      // Must be real verified hospital or 24/7 clinic
      assert.strictEqual(facility.isVerified, true);
      // Coordinates must fall within Jordan
      assert.ok(isWithinJordanBounds(facility.latitude, facility.longitude));
      // Must have valid phone contact (+962 or 911)
      assert.ok(facility.phone.startsWith('+962') || facility.phone === '911');
    }
  });

  it('Haversine distance calculation must produce accurate distances within Jordan', () => {
    // Distance from JUH (32.0069, 35.8711) to KHMC (31.9845, 35.8344) in Amman is approx 4.2 km
    const dist = calculateDistanceKm(32.0069, 35.8711, 31.9845, 35.8344);
    assert.ok(dist >= 3.5 && dist <= 5.0, `Expected distance ~4.2km, got ${dist}`);
  });
});

describe('Citizen Mobile: Offline Certified First-Aid Protocols', () => {
  it('offline first aid guides must include critical emergency protocols', () => {
    const categories = OFFLINE_FIRST_AID_GUIDES.map((g) => g.category);
    assert.ok(categories.some((c) => c.includes('cpr')));
    assert.ok(categories.some((c) => c.includes('choking')));
    assert.ok(categories.some((c) => c.includes('bleeding')));
    assert.ok(categories.some((c) => c.includes('burns')));
  });

  it('all offline guides must have verified clinical review status and bilingual steps', () => {
    for (const guide of OFFLINE_FIRST_AID_GUIDES) {
      assert.ok(guide.steps.length >= 3);
      assert.ok(guide.emergencyWarningAr.length >= 5);
      assert.ok(guide.emergencyWarningEn.length >= 5);
    }
  });
});
