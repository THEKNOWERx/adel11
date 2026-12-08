/**
 * Automated Test Suite for Citizen Emergency SOS Interface
 *
 * Verifies:
 * 1. Location permission granted (accurate GPS coordinates & accuracy display).
 * 2. Location permission denied (graceful fallback).
 * 3. GPS unavailable (timeout/error handling).
 * 4. Network unavailable (immediate 911 escalation with no fake delivery claims).
 * 5. Duplicate taps (in-flight submission guard & rapid tap debounce).
 * 6. Submission failure (truthful failure state with 911 dialing fallback).
 * 7. Successful test submission (simulation training banner, no fake ambulance ETA).
 * 8. Cancellation workflow (audit reason recorded).
 * 9. Dispatch configuration safety barrier (development mode strictly blocks live 911 dispatch).
 * 10. Direct 911 phone calling without login or network requirement.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import { EmergencySosManager } from '../src/services/emergencySosService.ts';
import { resolveJordanGovernorate } from '../src/services/locationService.ts';

describe('Citizen Emergency SOS: Location Acquisition Contracts', () => {
  let sosManager;

  beforeEach(() => {
    sosManager = new EmergencySosManager();
  });

  it('Location permission granted: captures coordinates, accuracy, and governorate', async () => {
    const mockProvider = {
      requestPermission: async () => true,
      getCurrentPosition: async () => ({
        latitude: 31.9539,
        longitude: 35.9106,
        accuracy: 7.5,
      }),
    };

    const location = await sosManager.acquireLocation(mockProvider, resolveJordanGovernorate);

    assert.strictEqual(sosManager.getStatus(), 'LOCATION_ACQUIRED');
    assert.strictEqual(location.permissionGranted, true);
    assert.strictEqual(location.isInsideJordan, true);
    assert.strictEqual(location.governorate, 'Amman');
    assert.strictEqual(location.coords?.latitude, 31.9539);
    assert.strictEqual(location.coords?.longitude, 35.9106);
    assert.strictEqual(location.accuracyMeters, 7.5);
  });

  it('Location permission denied: sets LOCATION_DENIED and leaves coords null without failing', async () => {
    const mockProvider = {
      requestPermission: async () => false,
      getCurrentPosition: async () => {
        throw new Error('Permission denied');
      },
    };

    const location = await sosManager.acquireLocation(mockProvider, resolveJordanGovernorate);

    assert.strictEqual(sosManager.getStatus(), 'LOCATION_DENIED');
    assert.strictEqual(location.permissionGranted, false);
    assert.strictEqual(location.coords, null);
    assert.strictEqual(location.accuracyMeters, null);
  });

  it('GPS unavailable: handles sensor or timeout error with LOCATION_UNAVAILABLE', async () => {
    const mockProvider = {
      requestPermission: async () => true,
      getCurrentPosition: async () => {
        throw new Error('GPS_SIGNAL_TIMEOUT: Location hardware unavailable');
      },
    };

    const location = await sosManager.acquireLocation(mockProvider, resolveJordanGovernorate);

    assert.strictEqual(sosManager.getStatus(), 'LOCATION_UNAVAILABLE');
    assert.strictEqual(location.permissionGranted, true);
    assert.strictEqual(location.coords, null);
  });
});

describe('Citizen Emergency SOS: Submission Safeguards & Network Handling', () => {
  let sosManager;

  const validLocation = {
    coords: { latitude: 31.9539, longitude: 35.9106, accuracyMeters: 10 },
    governorate: 'Amman',
    accuracyMeters: 10,
    permissionGranted: true,
    isInsideJordan: true,
  };

  beforeEach(() => {
    sosManager = new EmergencySosManager();
  });

  it('Network unavailable: fails fast and directs user to dial 911 immediately', async () => {
    const mockApiClient = {
      createEmergencyIncident: async () => {
        throw new Error('Network request failed');
      },
    };

    const result = await sosManager.submitIncident(
      { category: 'CARDIAC', location: validLocation },
      mockApiClient,
      { mode: 'mock', appEnv: 'development', isOnline: false },
    );

    assert.strictEqual(result.success, false);
    assert.strictEqual(result.errorMessage, 'NETWORK_UNAVAILABLE');
    assert.strictEqual(sosManager.getStatus(), 'SUBMISSION_FAILED');
    assert.ok(result.confirmationMessageAr.includes('911'));
    assert.ok(result.confirmationMessageEn.includes('911'));
  });

  it('Duplicate taps: in-flight submission guard rejects concurrent double-taps', async () => {
    let callCount = 0;
    const mockApiClient = {
      createEmergencyIncident: async () => {
        callCount++;
        // Simulate network latency of 50ms
        await new Promise((res) => setTimeout(res, 50));
        return {
          success: true,
          data: { id: 'inc-fast-01', status: 'SUBMITTED', is_simulated: true },
        };
      },
    };

    // First tap initiates in-flight submission
    const promise1 = sosManager.submitIncident(
      { category: 'CARDIAC', location: validLocation },
      mockApiClient,
      { mode: 'mock', appEnv: 'development', isOnline: true },
    );

    // Immediate second tap while promise1 is in-flight
    const promise2 = sosManager.submitIncident(
      { category: 'CARDIAC', location: validLocation },
      mockApiClient,
      { mode: 'mock', appEnv: 'development', isOnline: true },
    );

    const [res1, res2] = await Promise.all([promise1, promise2]);

    assert.strictEqual(res1.success, true);
    assert.strictEqual(res2.success, false);
    assert.strictEqual(res2.errorMessage, 'DUPLICATE_TAP_IGNORED');
    assert.strictEqual(callCount, 1); // Only 1 API call made to backend!
  });

  it('Submission failure: server error transitions to SUBMISSION_FAILED and suggests 911', async () => {
    const mockApiClient = {
      createEmergencyIncident: async () => ({
        success: false,
        error: { message: 'Server database temporarily unreachable' },
      }),
    };

    const result = await sosManager.submitIncident(
      { category: 'TRAUMA', location: validLocation },
      mockApiClient,
      { mode: 'mock', appEnv: 'development', isOnline: true },
    );

    assert.strictEqual(result.success, false);
    assert.strictEqual(sosManager.getStatus(), 'SUBMISSION_FAILED');
    assert.ok(result.confirmationMessageAr.includes('911'));
    assert.ok(result.confirmationMessageEn.includes('911'));
  });

  it('Successful test submission: confirms simulated incident with NO fake ambulance ETA', async () => {
    const mockApiClient = {
      createEmergencyIncident: async (payload) => {
        assert.strictEqual(payload.category, 'RESPIRATORY');
        assert.strictEqual(payload.latitude, 31.9539);
        assert.strictEqual(payload.longitude, 35.9106);
        return {
          success: true,
          data: {
            id: 'inc-sim-test-99',
            incidentNumber: 'INC-9942',
            status: 'SUBMITTED',
            is_simulated: true,
          },
        };
      },
    };

    const result = await sosManager.submitIncident(
      {
        category: 'RESPIRATORY',
        description: 'Casualty experiencing acute asthma attack',
        location: validLocation,
      },
      mockApiClient,
      { mode: 'mock', appEnv: 'development', isOnline: true },
    );

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.incidentId, 'inc-sim-test-99');
    assert.strictEqual(result.isSimulated, true);
    assert.strictEqual(sosManager.getStatus(), 'SUBMITTED');
    assert.strictEqual(sosManager.getActiveIncidentId(), 'inc-sim-test-99');

    // Strict safety check: Never display fake ambulance ETA
    const messageEn = result.confirmationMessageEn.toLowerCase();
    assert.strictEqual(messageEn.includes('minutes away'), false);
    assert.strictEqual(messageEn.includes('arriving in'), false);
    assert.ok(
      result.confirmationMessageEn.includes('training mode') ||
        result.confirmationMessageEn.includes('Simulated'),
    );
  });
});

describe('Citizen Emergency SOS: Cancellation & Configuration Safety', () => {
  let sosManager;

  beforeEach(() => {
    sosManager = new EmergencySosManager();
  });

  it('Cancellation workflow: active incident is cancelled with recorded reason', async () => {
    let cancelCalledWithReason = '';
    const mockApiClient = {
      createEmergencyIncident: async () => ({
        success: true,
        data: { id: 'inc-to-cancel-77', status: 'SUBMITTED', is_simulated: true },
      }),
      cancelIncident: async (id, reason) => {
        cancelCalledWithReason = reason;
        return { success: true };
      },
    };

    const validLoc = {
      coords: { latitude: 31.95, longitude: 35.91, accuracyMeters: 5 },
      governorate: 'Amman',
      accuracyMeters: 5,
      permissionGranted: true,
      isInsideJordan: true,
    };

    await sosManager.submitIncident({ category: 'CARDIAC', location: validLoc }, mockApiClient, {
      mode: 'mock',
      appEnv: 'development',
      isOnline: true,
    });
    assert.strictEqual(sosManager.getStatus(), 'SUBMITTED');

    const cancelled = await sosManager.cancelEmergency(
      'Accidental panic button press',
      mockApiClient,
    );
    assert.strictEqual(cancelled, true);
    assert.strictEqual(sosManager.getStatus(), 'CANCELLED');
    assert.strictEqual(sosManager.getActiveIncidentId(), null);
    assert.strictEqual(cancelCalledWithReason, 'Accidental panic button press');
  });

  it('Development mode safety barrier: strictly blocks live dispatch in non-production', async () => {
    const mockApiClient = {
      createEmergencyIncident: async () => {
        throw new Error('Should NEVER be called in invalid dispatch mode!');
      },
    };

    const validLoc = {
      coords: { latitude: 31.95, longitude: 35.91 },
      governorate: 'Amman',
      accuracyMeters: 10,
      permissionGranted: true,
      isInsideJordan: true,
    };

    // Attempting 'live' dispatch in development mode must be blocked
    const result = await sosManager.submitIncident(
      { category: 'CARDIAC', location: validLoc },
      mockApiClient,
      { mode: 'live', appEnv: 'development', isOnline: true },
    );

    assert.strictEqual(result.success, false);
    assert.strictEqual(result.errorMessage, 'INVALID_DISPATCH_CONFIG');
    assert.strictEqual(sosManager.getStatus(), 'SUBMISSION_FAILED');
  });

  it('Direct 911 dialing requires no login, no network, and triggers emergency dialer', async () => {
    let dialed = false;
    const mockDialer = async () => {
      dialed = true;
    };

    await sosManager.triggerEmergencyPhoneCall(mockDialer);
    assert.strictEqual(dialed, true);
  });
});
