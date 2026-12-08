/**
 * On-demand medical transport (responder side): offers countdown, trip steps, truthful failures.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import {
  RideOfferService,
  TRIP_STEPS,
  liveOffers,
  nextTripStep,
  offerSecondsLeft,
} from '../src/services/rideOfferService.ts';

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

const NOW = Date.parse('2026-12-08T10:00:00Z');
const offer = (id, secondsFromNow) => ({
  offer_id: id,
  incident_id: `inc-${id}`,
  expires_at: new Date(NOW + secondsFromNow * 1000).toISOString(),
});

describe('Offer countdown', () => {
  it('counts down whole seconds and never goes negative', () => {
    assert.strictEqual(offerSecondsLeft(offer('a', 30), NOW), 30);
    assert.strictEqual(offerSecondsLeft(offer('a', 0.2), NOW), 1);
    assert.strictEqual(offerSecondsLeft(offer('a', -5), NOW), 0);
  });

  it('hides expired offers and sorts soonest-expiring first', () => {
    const live = liveOffers([offer('late', 25), offer('gone', -1), offer('soon', 5)], NOW);
    assert.deepStrictEqual(
      live.map((o) => o.offer_id),
      ['soon', 'late'],
    );
  });
});

describe('Trip steps', () => {
  it('follows ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED', () => {
    assert.deepStrictEqual(
      TRIP_STEPS.map((s) => s.to),
      ['EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED'],
    );
    assert.strictEqual(nextTripStep('COMPLETED'), null);
    assert.strictEqual(nextTripStep('CANCELLED'), null);
  });

  it('sends the next status with the expected version', async () => {
    const api = fakeApi(() => envelope({ status: 'EN_ROUTE', version: 4 }));
    const res = await new RideOfferService(api).advance({
      incident_id: 'inc-1',
      status: 'ACCEPTED',
      version: 3,
    });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(api.calls[0].endpoint, '/api/v1/incidents/inc-1/status');
    const body = JSON.parse(api.calls[0].options.body);
    assert.strictEqual(body.to_status, 'EN_ROUTE');
    assert.strictEqual(body.expected_version, 3);
  });

  it('refuses to advance a finished trip without calling the API', async () => {
    const api = fakeApi(() => envelope({}));
    const res = await new RideOfferService(api).advance({
      incident_id: 'x',
      status: 'COMPLETED',
      version: 9,
    });
    assert.strictEqual(res.ok, false);
    assert.strictEqual(api.calls.length, 0);
  });
});

describe('Truthful failures', () => {
  it('reports a network failure as NOT recorded (no simulated success)', async () => {
    const api = fakeApi(() => {
      throw new TypeError('Network request failed');
    });
    const res = await new RideOfferService(api).accept('o1');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errorCode, 'NETWORK_ERROR');
    assert.match(res.messageEn, /NOT recorded/);
  });

  it('explains a conflict when the offer expired or was cancelled', async () => {
    const api = fakeApi(() => envelope(null, { code: 'CONFLICT', message: 'Offer expired' }));
    const res = await new RideOfferService(api).accept('o1');
    assert.strictEqual(res.ok, false);
    assert.strictEqual(res.errorCode, 'CONFLICT');
  });

  it('uses the documented endpoints', async () => {
    const api = fakeApi(() => envelope([]));
    const svc = new RideOfferService(api);
    await svc.listPending();
    await svc.decline('o9');
    assert.deepStrictEqual(
      api.calls.map((c) => [c.endpoint, c.options.method ?? 'GET']),
      [
        ['/api/v1/rides/offers/pending', 'GET'],
        ['/api/v1/rides/offers/o9/decline', 'POST'],
      ],
    );
  });
});
