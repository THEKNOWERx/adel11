/**
 * On-demand medical transport: responder side.
 *
 * Pure module (no React Native imports) so it can be unit-tested with node:test.
 *
 * Flow:
 *   pending offer (30s TTL) -> accept -> ACCEPTED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED
 *
 * Truthfulness rule: every status change must be confirmed by the backend. A network failure
 * is reported as a failure; it is never turned into a simulated success.
 */

import type {
  ApiResponseEnvelope,
  IncidentOperationalStatus,
  RideDispatchOffer,
  RideTracking,
} from '../../../../packages/shared-types/src/index.ts';

export interface RideOfferApiLike {
  request<T>(endpoint: string, options?: RequestInit): Promise<ApiResponseEnvelope<T>>;
}

export type OfferResult<T> =
  { ok: true; data: T } | { ok: false; errorCode: string; messageAr: string; messageEn: string };

export interface TripStep {
  from: IncidentOperationalStatus;
  to: IncidentOperationalStatus;
  labelAr: string;
  labelEn: string;
}

/** The single next action the crew can take from each status, in trip order. */
export const TRIP_STEPS: TripStep[] = [
  {
    from: 'ACCEPTED',
    to: 'EN_ROUTE',
    labelAr: 'انطلقت نحو المريض',
    labelEn: 'Start driving to patient',
  },
  {
    from: 'EN_ROUTE',
    to: 'ARRIVED',
    labelAr: 'وصلت إلى موقع المريض',
    labelEn: 'Arrived at pickup',
  },
  {
    from: 'ARRIVED',
    to: 'IN_PROGRESS',
    labelAr: 'بدء الرحلة / الرعاية',
    labelEn: 'Start trip / care',
  },
  {
    from: 'IN_PROGRESS',
    to: 'COMPLETED',
    labelAr: 'إنهاء الرحلة واستلام المبلغ نقداً',
    labelEn: 'Complete trip & collect cash',
  },
];

export function nextTripStep(status: IncidentOperationalStatus): TripStep | null {
  return TRIP_STEPS.find((s) => s.from === status) ?? null;
}

/** Whole seconds left before an offer expires (never negative). */
export function offerSecondsLeft(
  offer: Pick<RideDispatchOffer, 'expires_at'>,
  nowMs: number,
): number {
  const left = Math.ceil((Date.parse(offer.expires_at) - nowMs) / 1000);
  return Number.isFinite(left) ? Math.max(0, left) : 0;
}

/** Live offers only, soonest-expiring first. */
export function liveOffers(offers: RideDispatchOffer[], nowMs: number): RideDispatchOffer[] {
  return offers
    .filter((o) => offerSecondsLeft(o, nowMs) > 0)
    .sort((a, b) => Date.parse(a.expires_at) - Date.parse(b.expires_at));
}

const NETWORK_AR = 'تعذر الاتصال بالخادم. لم يتم تسجيل الإجراء، حاول مرة أخرى.';
const NETWORK_EN = 'Could not reach the server. The action was NOT recorded; please retry.';

export class RideOfferService {
  private readonly api: RideOfferApiLike;

  constructor(api: RideOfferApiLike) {
    this.api = api;
  }

  async listPending(): Promise<OfferResult<RideDispatchOffer[]>> {
    return this.call<RideDispatchOffer[]>('/api/v1/rides/offers/pending');
  }

  async accept(offerId: string): Promise<OfferResult<RideTracking>> {
    return this.call<RideTracking>(`/api/v1/rides/offers/${offerId}/accept`, { method: 'POST' });
  }

  async decline(offerId: string): Promise<OfferResult<{ status: string }>> {
    return this.call<{ status: string }>(`/api/v1/rides/offers/${offerId}/decline`, {
      method: 'POST',
    });
  }

  async track(incidentId: string): Promise<OfferResult<RideTracking>> {
    return this.call<RideTracking>(`/api/v1/rides/${incidentId}`);
  }

  /** Moves the trip one step forward, guarded by the incident version (optimistic locking). */
  async advance(trip: RideTracking): Promise<OfferResult<{ status: string; version: number }>> {
    const step = nextTripStep(trip.status as IncidentOperationalStatus);
    if (!step) {
      return {
        ok: false,
        errorCode: 'INVALID_TRANSITION',
        messageAr: 'لا يوجد إجراء متاح لهذه الحالة.',
        messageEn: 'No action available for this status.',
      };
    }
    return this.call<{ status: string; version: number }>(
      `/api/v1/incidents/${trip.incident_id}/status`,
      {
        method: 'POST',
        body: JSON.stringify({
          to_status: step.to,
          expected_version: trip.version,
          notes: `Transport trip: ${step.labelEn}`,
        }),
      },
    );
  }

  private async call<T>(endpoint: string, options?: RequestInit): Promise<OfferResult<T>> {
    try {
      const res = await this.api.request<T>(endpoint, options);
      if (res.success && res.data !== undefined && res.data !== null) {
        return { ok: true, data: res.data };
      }
      const code = res.error?.code ?? 'UNKNOWN_ERROR';
      if (code === 'CONFLICT' || code === 'CONCURRENCY_ERROR') {
        return {
          ok: false,
          errorCode: code,
          messageAr: 'تغيرت حالة الطلب (ربما ألغاه المريض أو انتهت مهلة العرض). تم تحديث الشاشة.',
          messageEn: 'The request changed (cancelled or offer expired). The screen was refreshed.',
        };
      }
      const msg = res.error?.message ?? 'Request failed';
      return { ok: false, errorCode: code, messageAr: msg, messageEn: msg };
    } catch {
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        messageAr: NETWORK_AR,
        messageEn: NETWORK_EN,
      };
    }
  }
}
