/**
 * On-demand medical transport (citizen side): pricing, demo simulator, and truthful failures.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import {
  ACTIVE_PHASES,
  RideDemoSimulator,
  RideService,
  estimateDemoFare,
  formatJod,
  roadDistanceKm,
} from '../src/services/rideService.ts';

const PICKUP = { latitude: 31.9539, longitude: 35.9106 };
const DROPOFF = { latitude: 31.9822, longitude: 35.8645, label: 'Hospital' };

const envelope = (data, error = null) => ({
  success: error === null,
  data,
  error,
  timestamp: new Date().toISOString(),
  correlationId: 'test',
});

function fakeApi(handler) {
  const calls = [];
  return {
    calls,
    async request(endpoint, options = {}) {
      calls.push({ endpoint, options });
      return handler(endpoint, options);
    },
  };
}

describe('Fare estimation mirrors the server tariff', () => {
  it('applies minimum fare and rounds to the nearest half dinar', () => {
    assert.strictEqual(estimateDemoFare('EMERGENCY_AMBULANCE', 0), 25);
    assert.strictEqual(estimateDemoFare('PATIENT_TRANSPORT', 0), 15);
    // 12 + 20 * 0.5 = 22
    assert.strictEqual(estimateDemoFare('PATIENT_TRANSPORT', 20), 22);
    // 20 + 13 * 0.75 = 29.75 -> 30
    assert.strictEqual(estimateDemoFare('EMERGENCY_AMBULANCE', 13), 30);
  });

  it('uses road distance (1.3x straight line) and formats JOD', () => {
    const d = roadDistanceKm(PICKUP, DROPOFF);
    assert.ok(d > 5 && d < 8, `unexpected distance ${d}`);
    assert.strictEqual(formatJod(22), '22.00 JOD');
    assert.strictEqual(formatJod(null), '—');
  });
});

describe('Demo simulator journey', () => {
  it('moves SEARCHING -> MATCHED -> ARRIVING -> ARRIVED -> ON_TRIP -> COMPLETED', () => {
    let now = 1_000_000;
    const sim = new RideDemoSimulator(() => now);
    const ride = sim.request({
      service_type: 'PATIENT_TRANSPORT',
      pickup: PICKUP,
      dropoff: DROPOFF,
    });
    assert.strictEqual(ride.is_simulated, true);

    const phaseAt = (sec) => {
      now = 1_000_000 + sec * 1000;
      return sim.track(ride.incident_id);
    };
    assert.strictEqual(phaseAt(1).phase, 'SEARCHING');
    assert.strictEqual(phaseAt(1).unit, null);
    assert.strictEqual(phaseAt(6).phase, 'MATCHED');
    const arriving = phaseAt(20);
    assert.strictEqual(arriving.phase, 'ARRIVING');
    assert.ok(arriving.unit && arriving.eta_minutes >= 1);
    assert.strictEqual(phaseAt(32).phase, 'ARRIVED');
    assert.strictEqual(phaseAt(45).phase, 'ON_TRIP');
    const done = phaseAt(61);
    assert.strictEqual(done.phase, 'COMPLETED');
    assert.strictEqual(done.final_fare_jod, done.estimated_fare_jod);
    assert.ok(!ACTIVE_PHASES.has('COMPLETED'));
  });

  it('cancels and only accepts a rating after completion', () => {
    let now = 0;
    const sim = new RideDemoSimulator(() => now);
    const ride = sim.request({ service_type: 'EMERGENCY_AMBULANCE', pickup: PICKUP });
    assert.strictEqual(sim.rate(ride.incident_id, 5), null);
    now = 61_000;
    assert.strictEqual(sim.rate(ride.incident_id, 5).citizen_rating, 5);

    const other = sim.request({ service_type: 'EMERGENCY_AMBULANCE', pickup: PICKUP });
    sim.cancel(other.incident_id);
    assert.strictEqual(sim.track(other.incident_id).phase, 'CANCELLED');
  });
});

describe('RideService against the API', () => {
  it('sends an idempotency key with the request', async () => {
    const api = fakeApi(() => envelope({ incident_id: 'abc', phase: 'SEARCHING' }));
    const svc = new RideService(api);
    const res = await svc.requestRide({ service_type: 'EMERGENCY_AMBULANCE', pickup: PICKUP });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.isDemo, false);
    const { endpoint, options } = api.calls[0];
    assert.strictEqual(endpoint, '/api/v1/rides');
    assert.ok(options.headers['X-Idempotency-Key']);
    assert.strictEqual(
      JSON.parse(options.body).idempotency_key,
      options.headers['X-Idempotency-Key'],
    );
  });

  it('reports a network failure instead of faking a dispatched ambulance', async () => {
    const api = fakeApi(() => {
      throw new TypeError('Network request failed');
    });
    const svc = new RideService(api);
    const res = await svc.requestRide({ service_type: 'EMERGENCY_AMBULANCE', pickup: PICKUP });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errorCode, 'NETWORK_ERROR');
    assert.match(res.messageEn, /911/);
  });

  it('passes through server errors such as no available units', async () => {
    const api = fakeApi(() =>
      envelope(null, { code: 'CONFLICT', message: 'Active request exists' }),
    );
    const res = await new RideService(api).requestRide({
      service_type: 'PATIENT_TRANSPORT',
      pickup: PICKUP,
      dropoff: DROPOFF,
    });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errorCode, 'CONFLICT');
  });

  it('validates ratings locally before calling the API', async () => {
    const api = fakeApi(() => envelope({}));
    const svc = new RideService(api);
    for (const bad of [0, 6, 3.5]) {
      const res = await svc.rate('abc', bad);
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.errorCode, 'VALIDATION_ERROR');
    }
    assert.strictEqual(api.calls.length, 0);
  });

  it('never touches the network in demo mode', async () => {
    const api = fakeApi(() => {
      throw new Error('should not be called');
    });
    const svc = new RideService(api, { demoMode: true });
    const res = await svc.requestRide({ service_type: 'EMERGENCY_AMBULANCE', pickup: PICKUP });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.isDemo, true);
    assert.strictEqual(api.calls.length, 0);
  });
});
