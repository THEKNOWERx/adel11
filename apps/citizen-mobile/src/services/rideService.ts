/**
 * On-demand medical transport client (ride-hailing style ambulance & patient transport).
 *
 * Safety rules:
 * - No fake ambulances or ETAs: when the server is unreachable, the caller gets a truthful
 *   failure and the UI escalates to 911.
 * - The optional demo simulator only runs when EXPO_PUBLIC_RIDE_DEMO=true and every
 *   result it produces is flagged `isDemo` so the UI labels it clearly.
 */

import type {
  ApiResponseEnvelope,
  CreateRideRequestPayload,
  MedicalServiceType,
  RideFareEstimate,
  RideFareEstimateRequest,
  RideGeoPoint,
  RideTracking,
} from '../../../../packages/shared-types/src/index.ts';

export interface RideApiLike {
  request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponseEnvelope<T>>;
}

export type RideResult<T> =
  | { ok: true; data: T; isDemo: boolean }
  | { ok: false; errorCode: string; messageAr: string; messageEn: string };

const NETWORK_FAILURE_AR = 'تعذر الاتصال بالخادم. في الحالات الطارئة اتصل فوراً بـ 911.';
const NETWORK_FAILURE_EN = 'Could not reach the server. In an emergency, call 911 immediately.';

export const SERVICE_OPTIONS: ReadonlyArray<{
  type: MedicalServiceType;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  icon: string;
}> = [
  {
    type: 'EMERGENCY_AMBULANCE',
    titleAr: 'إسعاف طارئ',
    titleEn: 'Emergency ambulance',
    subtitleAr: 'أقرب سيارة إسعاف مجهزة بمسعف',
    subtitleEn: 'Nearest staffed ambulance',
    icon: '🚑',
  },
  {
    type: 'PATIENT_TRANSPORT',
    titleAr: 'نقل مريض',
    titleEn: 'Patient transport',
    subtitleAr: 'مستشفى، غسيل كلى، خروج من المستشفى',
    subtitleEn: 'Hospital, dialysis, discharge',
    icon: '🚐',
  },
];

/** Human readable labels for each trip phase. */
export const PHASE_LABELS: Record<RideTracking['phase'], { ar: string; en: string }> = {
  SEARCHING: { ar: 'جاري البحث عن أقرب وحدة...', en: 'Finding the nearest unit...' },
  MATCHED: { ar: 'تم قبول طلبك', en: 'Your request was accepted' },
  ARRIVING: { ar: 'الوحدة في الطريق إليك', en: 'Unit is on the way' },
  ARRIVED: { ar: 'وصلت الوحدة إلى موقعك', en: 'Unit has arrived' },
  ON_TRIP: { ar: 'في الطريق إلى الوجهة', en: 'On the way to destination' },
  COMPLETED: { ar: 'اكتملت الخدمة', en: 'Service completed' },
  CANCELLED: { ar: 'تم إلغاء الطلب', en: 'Request cancelled' },
  REJECTED: { ar: 'تعذر تنفيذ الطلب', en: 'Request could not be fulfilled' },
};

export const ACTIVE_PHASES: ReadonlySet<RideTracking['phase']> = new Set([
  'SEARCHING',
  'MATCHED',
  'ARRIVING',
  'ARRIVED',
  'ON_TRIP',
]);

export function formatJod(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—';
  return `${amount.toFixed(2)} JOD`;
}

function failure<T>(code: string, message?: string): RideResult<T> {
  return {
    ok: false,
    errorCode: code,
    messageAr:
      code === 'NETWORK_ERROR' || code === 'REQUEST_TIMEOUT'
        ? NETWORK_FAILURE_AR
        : message || NETWORK_FAILURE_AR,
    messageEn:
      code === 'NETWORK_ERROR' || code === 'REQUEST_TIMEOUT'
        ? NETWORK_FAILURE_EN
        : message || NETWORK_FAILURE_EN,
  };
}

async function call<T>(promise: Promise<ApiResponseEnvelope<T>>): Promise<RideResult<T>> {
  let res: ApiResponseEnvelope<T>;
  try {
    res = await promise;
  } catch {
    return failure<T>('NETWORK_ERROR');
  }
  if (res.success && res.data) return { ok: true, data: res.data, isDemo: false };
  return failure<T>(res.error?.code || 'UNKNOWN_ERROR', res.error?.message);
}

export class RideService {
  private readonly api: RideApiLike;
  private readonly demo: RideDemoSimulator | null;

  constructor(api: RideApiLike, options: { demoMode?: boolean; now?: () => number } = {}) {
    this.api = api;
    this.demo = options.demoMode ? new RideDemoSimulator(options.now) : null;
  }

  get isDemoMode(): boolean {
    return this.demo !== null;
  }

  async estimate(payload: RideFareEstimateRequest): Promise<RideResult<RideFareEstimate>> {
    if (this.demo) return { ok: true, data: this.demo.estimate(payload), isDemo: true };
    return call(
      this.api.request<RideFareEstimate>('/api/v1/rides/estimate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    );
  }

  async requestRide(payload: CreateRideRequestPayload): Promise<RideResult<RideTracking>> {
    if (this.demo) return { ok: true, data: this.demo.request(payload), isDemo: true };
    const idempotencyKey =
      payload.idempotency_key || `ride-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    return call(
      this.api.request<RideTracking>('/api/v1/rides', {
        method: 'POST',
        headers: { 'X-Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ ...payload, idempotency_key: idempotencyKey }),
      }),
    );
  }

  async track(incidentId: string): Promise<RideResult<RideTracking>> {
    if (this.demo) {
      const data = this.demo.track(incidentId);
      return data ? { ok: true, data, isDemo: true } : failure('NOT_FOUND');
    }
    return call(this.api.request<RideTracking>(`/api/v1/rides/${encodeURIComponent(incidentId)}`));
  }

  async cancel(incidentId: string, reason: string): Promise<RideResult<unknown>> {
    if (this.demo) {
      this.demo.cancel(incidentId);
      return { ok: true, data: null, isDemo: true };
    }
    return call(
      this.api.request<unknown>(`/api/v1/incidents/${encodeURIComponent(incidentId)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    );
  }

  async rate(
    incidentId: string,
    rating: number,
    comment?: string,
  ): Promise<RideResult<RideTracking>> {
    if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      return failure('VALIDATION_ERROR', 'Rating must be between 1 and 5.');
    }
    if (this.demo) {
      const data = this.demo.rate(incidentId, rating);
      return data ? { ok: true, data, isDemo: true } : failure('NOT_FOUND');
    }
    return call(
      this.api.request<RideTracking>(`/api/v1/rides/${encodeURIComponent(incidentId)}/rate`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment || null }),
      }),
    );
  }
}

// ---------------------------------------------------------------------------
// Demo simulator (EXPO_PUBLIC_RIDE_DEMO=true only). Mirrors server tariffs.
// ---------------------------------------------------------------------------

const DEMO_TARIFFS: Record<MedicalServiceType, { base: number; perKm: number; min: number }> = {
  EMERGENCY_AMBULANCE: { base: 20, perKm: 0.75, min: 25 },
  PATIENT_TRANSPORT: { base: 12, perKm: 0.5, min: 15 },
};

export function roadDistanceKm(a: RideGeoPoint, b: RideGeoPoint): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLng = ((b.longitude - a.longitude) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.3 * 100) / 100;
}

export function estimateDemoFare(type: MedicalServiceType, distanceKm: number): number {
  const t = DEMO_TARIFFS[type];
  return Math.round(Math.max(t.base + distanceKm * t.perKm, t.min) * 2) / 2;
}

interface DemoRide {
  tracking: RideTracking;
  createdAtMs: number;
  unitStart: RideGeoPoint;
  cancelled: boolean;
}

/** Phase timeline in seconds since the request was created. */
const DEMO_TIMELINE: Array<{
  at: number;
  phase: RideTracking['phase'];
  status: RideTracking['status'];
}> = [
  { at: 0, phase: 'SEARCHING', status: 'APPROVED' },
  { at: 5, phase: 'MATCHED', status: 'ACCEPTED' },
  { at: 9, phase: 'ARRIVING', status: 'EN_ROUTE' },
  { at: 30, phase: 'ARRIVED', status: 'ARRIVED' },
  { at: 38, phase: 'ON_TRIP', status: 'IN_PROGRESS' },
  { at: 60, phase: 'COMPLETED', status: 'COMPLETED' },
];

export class RideDemoSimulator {
  private readonly rides = new Map<string, DemoRide>();
  private readonly now: () => number;

  constructor(now: () => number = () => Date.now()) {
    this.now = now;
  }

  estimate(payload: RideFareEstimateRequest): RideFareEstimate {
    const distance = payload.dropoff ? roadDistanceKm(payload.pickup, payload.dropoff) : 0;
    const t = DEMO_TARIFFS[payload.service_type];
    return {
      service_type: payload.service_type,
      currency: 'JOD',
      trip_distance_km: distance,
      estimated_fare_jod: estimateDemoFare(payload.service_type, distance),
      fare_breakdown: { base_jod: t.base, distance_jod: distance * t.perKm, minimum_jod: t.min },
      available_units: 3,
      nearest_unit_eta_minutes: 4,
      payment_method: 'CASH',
      disclaimer_ar: 'وضع تجريبي: لا توجد سيارة حقيقية.',
      disclaimer_en: 'Demo mode: no real vehicle.',
    };
  }

  request(payload: CreateRideRequestPayload): RideTracking {
    const id = `demo-${this.now()}`;
    const estimate = this.estimate(payload);
    const unitStart = {
      latitude: payload.pickup.latitude + 0.018,
      longitude: payload.pickup.longitude - 0.012,
    };
    const tracking: RideTracking = {
      incident_id: id,
      status: 'APPROVED',
      phase: 'SEARCHING',
      service_type: payload.service_type,
      pickup: payload.pickup,
      dropoff: payload.dropoff ?? null,
      scheduled_for: payload.scheduled_for ?? null,
      trip_distance_km: estimate.trip_distance_km,
      estimated_fare_jod: estimate.estimated_fare_jod,
      final_fare_jod: null,
      payment_method: 'CASH',
      eta_minutes: null,
      unit: null,
      citizen_rating: null,
      created_at: new Date(this.now()).toISOString(),
      version: 1,
      is_simulated: true,
    };
    this.rides.set(id, { tracking, createdAtMs: this.now(), unitStart, cancelled: false });
    return { ...tracking };
  }

  track(id: string): RideTracking | null {
    const ride = this.rides.get(id);
    if (!ride) return null;
    if (ride.cancelled)
      return { ...ride.tracking, phase: 'CANCELLED', status: 'CANCELLED', unit: null };

    const elapsed = (this.now() - ride.createdAtMs) / 1000;
    const step = [...DEMO_TIMELINE].reverse().find((s) => elapsed >= s.at) ?? DEMO_TIMELINE[0]!;
    const t = ride.tracking;
    t.phase = step.phase;
    t.status = step.status;

    if (step.phase === 'SEARCHING') {
      t.unit = null;
      t.eta_minutes = null;
    } else {
      const position = this.unitPosition(ride, elapsed);
      t.unit = {
        responder_profile_id: 'demo-unit',
        display_name: 'Demo Unit',
        profession: 'PARAMEDIC',
        vehicle_type:
          t.service_type === 'EMERGENCY_AMBULANCE' ? 'ALS_AMBULANCE' : 'PATIENT_TRANSPORT_VAN',
        vehicle_plate: 'DEMO-0000',
        organization_name_ar: 'وحدة تجريبية',
        organization_name_en: 'Demo provider',
        latitude: position.latitude,
        longitude: position.longitude,
        location_updated_at: new Date(this.now()).toISOString(),
      };
      t.eta_minutes =
        step.phase === 'MATCHED' || step.phase === 'ARRIVING'
          ? Math.max(1, Math.ceil((30 - elapsed) / 6))
          : step.phase === 'ON_TRIP'
            ? Math.max(1, Math.ceil((60 - elapsed) / 6))
            : null;
    }
    if (step.phase === 'COMPLETED') t.final_fare_jod = t.estimated_fare_jod;
    return { ...t, unit: t.unit ? { ...t.unit } : null };
  }

  cancel(id: string): void {
    const ride = this.rides.get(id);
    if (ride) ride.cancelled = true;
  }

  rate(id: string, rating: number): RideTracking | null {
    const current = this.track(id);
    const ride = this.rides.get(id);
    if (!current || !ride || current.phase !== 'COMPLETED') return null;
    ride.tracking.citizen_rating = rating;
    return { ...ride.tracking };
  }

  private unitPosition(ride: DemoRide, elapsed: number): RideGeoPoint {
    const lerp = (a: RideGeoPoint, b: RideGeoPoint, f: number): RideGeoPoint => ({
      latitude: a.latitude + (b.latitude - a.latitude) * f,
      longitude: a.longitude + (b.longitude - a.longitude) * f,
    });
    const pickup = ride.tracking.pickup;
    const dropoff = ride.tracking.dropoff ?? pickup;
    if (elapsed < 9) return ride.unitStart;
    if (elapsed < 30) return lerp(ride.unitStart, pickup, (elapsed - 9) / 21);
    if (elapsed < 38) return pickup;
    if (elapsed < 60) return lerp(pickup, dropoff, (elapsed - 38) / 22);
    return dropoff;
  }
}
