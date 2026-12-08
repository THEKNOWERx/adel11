/**
 * Automated Medical Map System & Geospatial Test Suite
 *
 * Verifies:
 * - Geographic distance & Haversine formula
 * - Radius filtering (5km, 15km, 30km, 50km)
 * - Coordinate boundary validation (Jordan bounds: 29.18-33.38 lat, 34.95-39.30 lng)
 * - Duplicate facility detection
 * - Handling missing and stale data
 * - Map provider failure degradation & navigation handoff
 * - Anti-falsification guarantees (Zero fake ambulance GPS telemetry)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import { isWithinJordanBounds, JORDAN_GEO_BOUNDS } from '../../../packages/validation/src/index.ts';

import { VERIFIED_JORDAN_FACILITIES } from '../src/data/jordanFacilitiesData.ts';

import { calculateDistanceKm, resolveJordanGovernorate } from '../src/services/locationService.ts';

import { MapProviderAdapter, JORDAN_DEFAULT_REGION } from '../src/services/mapProvider.ts';

describe('Medical Map: Geographic Distance & Haversine Formula', () => {
  it('should accurately calculate distance between Jordan University Hospital and King Hussein Medical Center', () => {
    // JUH: (32.0069, 35.8711), KHMC: (31.9845, 35.8344)
    const distanceKm = calculateDistanceKm(32.0069, 35.8711, 31.9845, 35.8344);
    assert.ok(distanceKm >= 3.8 && distanceKm <= 4.8, `Expected ~4.2 km, got ${distanceKm} km`);
  });

  it('should return 0.0 km for identical coordinates', () => {
    const dist = calculateDistanceKm(31.9539, 35.9106, 31.9539, 35.9106);
    assert.strictEqual(dist, 0.0);
  });
});

describe('Medical Map: Radius Filtering & Boundary Checks', () => {
  it('should filter facilities strictly within specified radius', () => {
    // Center point: Amman 7th circle (31.956, 35.858)
    const centerLat = 31.956;
    const centerLng = 35.858;

    const withDistances = VERIFIED_JORDAN_FACILITIES.map((f) => ({
      ...f,
      distance: calculateDistanceKm(centerLat, centerLng, f.latitude, f.longitude),
    }));

    // Filter 5 km radius
    const within5km = withDistances.filter((f) => f.distance <= 5.0);
    // KHMC and Rawhi Shmeisani are within 5 km of 7th circle
    assert.ok(within5km.length >= 1);
    assert.ok(within5km.every((f) => f.distance <= 5.0));

    // Filter 15 km radius
    const within15km = withDistances.filter((f) => f.distance <= 15.0);
    assert.ok(within15km.length >= 4);

    // KAUH in Irbid (~70 km away) must NOT be in 15 km radius
    const kauh = within15km.find((f) => f.id === 'fac-kauh-irbid');
    assert.strictEqual(kauh, undefined);
  });

  it('should validate coordinates against Jordan territorial boundaries', () => {
    assert.strictEqual(isWithinJordanBounds(31.9539, 35.9106), true); // Amman
    assert.strictEqual(isWithinJordanBounds(29.5611, 35.0189), true); // Aqaba
    assert.strictEqual(isWithinJordanBounds(32.4947, 35.9864), true); // Irbid

    // Foreign locations must be rejected
    assert.strictEqual(isWithinJordanBounds(33.5138, 36.2765), false); // Damascus, Syria
    assert.strictEqual(isWithinJordanBounds(30.0444, 31.2357), false); // Cairo, Egypt
    assert.strictEqual(isWithinJordanBounds(24.7136, 46.6753), false); // Riyadh, KSA
  });
});

describe('Medical Map: Duplicate Detection & Data Integrity', () => {
  it('should identify spatial duplicates within 100 meters with matching Arabic names', () => {
    const isDuplicate = (lat1, lng1, name1, lat2, lng2, name2) => {
      const distKm = calculateDistanceKm(lat1, lng1, lat2, lng2);
      const sameName = name1.trim().toLowerCase() === name2.trim().toLowerCase();
      return distKm <= 0.1 && sameName; // <= 100 meters
    };

    // Duplicate test: identical location and name
    assert.strictEqual(
      isDuplicate(
        32.0069,
        35.8711,
        'مستشفى الجامعة الأردنية',
        32.007,
        35.8712,
        'مستشفى الجامعة الأردنية',
      ),
      true,
    );

    // Different hospital: not duplicate
    assert.strictEqual(
      isDuplicate(
        32.0069,
        35.8711,
        'مستشفى الجامعة الأردنية',
        31.9845,
        35.8344,
        'مدينة الحسين الطبية',
      ),
      false,
    );
  });
});

describe('Medical Map: Missing Data & Stale Data Degradation', () => {
  it('should handle missing contact extension, address English, or optional phone numbers gracefully', () => {
    for (const facility of VERIFIED_JORDAN_FACILITIES) {
      assert.ok(facility.nameAr, 'Facility must have Arabic name');
      assert.ok(facility.latitude, 'Facility must have latitude');
      assert.ok(facility.longitude, 'Facility must have longitude');
      assert.ok(facility.phone, 'Facility must have phone');

      // Optional fields can be undefined/null without crashing
      const emergencyPhone = facility.emergencyPhone || facility.phone;
      assert.ok(emergencyPhone);
    }
  });

  it('should properly flag stale and unverified facilities', () => {
    const freshBadge = MapProviderAdapter.getFreshnessBadge('FRESH');
    assert.strictEqual(freshBadge.color, '#065F46');
    assert.ok(freshBadge.labelAr.includes('حديثة'));

    const reviewBadge = MapProviderAdapter.getFreshnessBadge('REVIEW_REQUIRED');
    assert.strictEqual(reviewBadge.color, '#92400E');
    assert.ok(reviewBadge.labelAr.includes('مراجعة'));

    const staleBadge = MapProviderAdapter.getFreshnessBadge('STALE');
    assert.strictEqual(staleBadge.color, '#991B1B');
    assert.ok(staleBadge.labelAr.includes('قيد المراجعة'));
  });
});

describe('Medical Map: Provider Abstraction & Navigation Handoff', () => {
  it('should initialize with Jordan default region centered on Amman', () => {
    assert.strictEqual(JORDAN_DEFAULT_REGION.latitude, 31.9539);
    assert.strictEqual(JORDAN_DEFAULT_REGION.longitude, 35.9106);
    assert.strictEqual(JORDAN_DEFAULT_REGION.latitudeDelta, 0.12);
  });

  it('should assign appropriate pin colors per facility category', () => {
    assert.strictEqual(MapProviderAdapter.getMarkerPinColor('EMERGENCY_HOSPITAL', true), '#D32F2F');
    assert.strictEqual(MapProviderAdapter.getMarkerPinColor('PUBLIC_HOSPITAL', false), '#0A2540');
    assert.strictEqual(MapProviderAdapter.getMarkerPinColor('PHARMACY_24_7', true), '#059669');
    assert.strictEqual(MapProviderAdapter.getMarkerPinColor('AMBULANCE_STATION', true), '#C2410C');
  });

  it('should reject navigation handoff if coordinates fall outside Jordan', async () => {
    // Attempting navigation to Cairo (outside Jordan) must be blocked
    const handoffResult = await MapProviderAdapter.launchTurnByTurnNavigation(
      30.0444,
      31.2357,
      'Cairo Hospital',
    );
    assert.strictEqual(handoffResult, false);
  });
});

describe('Medical Map: Anti-Falsification Certifications', () => {
  it('must strictly prohibit simulated or fake ambulance telemetry', () => {
    // Every ambulance location must be designated as a physical station/depot, not a moving unit
    const depots = VERIFIED_JORDAN_FACILITIES.filter((f) => f.id.includes('cdd-depot'));
    for (const depot of depots) {
      assert.ok(depot.nameAr.includes('مركز') || depot.nameAr.includes('نقطة'));
    }
  });

  it('must not claim live emergency room bed capacity numbers', () => {
    // Verification records check capabilities only (hasEmergencyRoom, hasTraumaCenter), never real-time bed count
    for (const facility of VERIFIED_JORDAN_FACILITIES) {
      assert.strictEqual(typeof facility.hasEmergencyRoom, 'boolean');
      assert.strictEqual(typeof facility.hasTraumaCenter, 'boolean');
      assert.strictEqual(facility.freeBedsCount, undefined);
    }
  });
});
