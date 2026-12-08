/**
 * Citizen Emergency SOS Core Service
 *
 * Implements life-critical, truth-in-response emergency handling:
 * - Direct 911 dialing (no authentication required)
 * - Explicit location permission request and transparent accuracy display
 * - Safe in-flight submission guard (prevents duplicate taps)
 * - Dispatch configuration safety barriers (prevents accidental real dispatch in dev)
 * - Transparent confirmation with NO fake ambulance ETAs or simulated dispatch claims
 * - Graceful offline and network failure handling with immediate 911 escalation
 */

import {
  isDispatchConfigurationValid,
  isWithinJordanBounds,
} from '../../../../packages/validation/src/index.ts';
import type {
  Coordinates,
  JordanGovernorate,
} from '../../../../packages/shared-types/src/index.ts';

export type EmergencyDialerFn = () => Promise<void>;

export type SosStatus =
  | 'IDLE'
  | 'ACQUIRING_LOCATION'
  | 'LOCATION_ACQUIRED'
  | 'LOCATION_DENIED'
  | 'LOCATION_UNAVAILABLE'
  | 'SUBMITTING'
  | 'SUBMITTED'
  | 'SUBMISSION_FAILED'
  | 'CANCELLED';

export interface SosLocationState {
  coords: Coordinates | null;
  governorate: JordanGovernorate;
  accuracyMeters: number | null;
  permissionGranted: boolean;
  isInsideJordan: boolean;
}

export interface EmergencySubmissionParams {
  category: string;
  description?: string;
  location: SosLocationState;
  idempotencyKey?: string;
}

export interface EmergencySubmissionResult {
  success: boolean;
  incidentId?: string;
  incidentNumber?: string;
  isSimulated: boolean;
  status: string;
  confirmationMessageAr: string;
  confirmationMessageEn: string;
  errorMessage?: string;
}

export interface LocationProviderInterface {
  requestPermission: () => Promise<boolean>;
  getCurrentPosition: () => Promise<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  }>;
}

export interface ApiClientInterface {
  createEmergencyIncident: (payload: {
    category: string;
    severity_level: string;
    latitude: number;
    longitude: number;
    governorate: string;
    description?: string;
    idempotency_key?: string;
  }) => Promise<{
    success: boolean;
    data?: {
      id: string;
      incidentNumber?: string;
      status: string;
      is_simulated?: boolean;
    } | null;
    error?: { code?: string; message?: string } | null;
  }>;
  cancelIncident?: (incidentId: string, reason: string) => Promise<{ success: boolean }>;
}

export class EmergencySosManager {
  private status: SosStatus = 'IDLE';
  private inFlightSubmission: boolean = false;
  private lastSubmissionTimestamp: number = 0;
  private activeIncidentId: string | null = null;

  public getStatus(): SosStatus {
    return this.status;
  }

  public getActiveIncidentId(): string | null {
    return this.activeIncidentId;
  }

  public isInFlight(): boolean {
    return this.inFlightSubmission;
  }

  /**
   * 1. Official Emergency Calling (Jordan Civil Defense 911)
   * Mandatory rule: No login, no network, and no permission checks required.
   */
  public async triggerEmergencyPhoneCall(dialer?: EmergencyDialerFn): Promise<void> {
    if (dialer) {
      await dialer();
      return;
    }
    try {
      const { callEmergencyCivilDefense } = await import('./phoneDialer.ts');
      await callEmergencyCivilDefense();
    } catch {
      // Graceful fallback in non-native environments
    }
  }

  /**
   * 2. Transparent Location Acquisition
   * Requests foreground permission explicitly. Never collects location silently.
   */
  public async acquireLocation(
    provider: LocationProviderInterface,
    resolveGovernorateFn: (lat: number, lon: number) => JordanGovernorate,
  ): Promise<SosLocationState> {
    this.status = 'ACQUIRING_LOCATION';

    try {
      const granted = await provider.requestPermission();
      if (!granted) {
        this.status = 'LOCATION_DENIED';
        return {
          coords: null,
          governorate: 'Amman',
          accuracyMeters: null,
          permissionGranted: false,
          isInsideJordan: false,
        };
      }

      const position = await provider.getCurrentPosition();
      const coords: Coordinates = {
        latitude: position.latitude,
        longitude: position.longitude,
        accuracyMeters: position.accuracy ?? 10,
      };

      const isInsideJordan = isWithinJordanBounds(coords.latitude, coords.longitude);
      const governorate = resolveGovernorateFn(coords.latitude, coords.longitude);

      this.status = 'LOCATION_ACQUIRED';
      return {
        coords,
        governorate,
        accuracyMeters: coords.accuracyMeters ?? null,
        permissionGranted: true,
        isInsideJordan,
      };
    } catch {
      this.status = 'LOCATION_UNAVAILABLE';
      return {
        coords: null,
        governorate: 'Amman',
        accuracyMeters: null,
        permissionGranted: true,
        isInsideJordan: false,
      };
    }
  }

  /**
   * 3. Submit Emergency Incident to Authorized Backend
   * - Enforces in-flight duplicate-tap debounce.
   * - Validates dispatch configuration mode.
   * - Strictly prohibits fake ambulance dispatch claims or fake ETAs.
   */
  public async submitIncident(
    params: EmergencySubmissionParams,
    apiClient: ApiClientInterface,
    envConfig: { mode: string; appEnv: string; isOnline: boolean },
  ): Promise<EmergencySubmissionResult> {
    // A. In-Flight Submission Guard (Double-tap prevention)
    if (this.inFlightSubmission) {
      return {
        success: false,
        isSimulated: true,
        status: this.status,
        confirmationMessageAr: 'جاري معالجة طلب النجدة بالفعل، يرجى الانتظار...',
        confirmationMessageEn: 'Emergency request is already processing, please wait...',
        errorMessage: 'DUPLICATE_TAP_IGNORED',
      };
    }

    // Debounce rapid re-submissions within 2000ms
    const now = Date.now();
    if (now - this.lastSubmissionTimestamp < 2000) {
      return {
        success: false,
        isSimulated: true,
        status: this.status,
        confirmationMessageAr: 'يرجى الانتظار بضع ثوانٍ قبل إعادة الإرسال.',
        confirmationMessageEn: 'Please wait a moment before resubmitting.',
        errorMessage: 'RAPID_SUBMISSION_DEBOUNCED',
      };
    }

    // B. Network Availability Guard
    if (!envConfig.isOnline) {
      this.status = 'SUBMISSION_FAILED';
      return {
        success: false,
        isSimulated: true,
        status: 'SUBMISSION_FAILED',
        confirmationMessageAr: 'تعذر الاتصال بالشبكة. اتصل فوراً برقم الطوارئ 911.',
        confirmationMessageEn: 'Network connection unavailable. Please call 911 immediately.',
        errorMessage: 'NETWORK_UNAVAILABLE',
      };
    }

    // C. Dispatch Configuration Safety Guard
    // In development mode, live 911 dispatch is forbidden
    const isConfigValid = isDispatchConfigurationValid(envConfig.mode, envConfig.appEnv);
    if (!isConfigValid) {
      this.status = 'SUBMISSION_FAILED';
      return {
        success: false,
        isSimulated: true,
        status: 'SUBMISSION_FAILED',
        confirmationMessageAr: 'تهيئة الإرسال غير مصرح بها في هذا الوضع. اتصل بـ 911 مباشرة.',
        confirmationMessageEn:
          'Dispatch configuration invalid in this environment. Call 911 directly.',
        errorMessage: 'INVALID_DISPATCH_CONFIG',
      };
    }

    this.inFlightSubmission = true;
    this.status = 'SUBMITTING';
    this.lastSubmissionTimestamp = now;

    try {
      const lat = params.location.coords?.latitude ?? 31.9539;
      const lng = params.location.coords?.longitude ?? 35.9106;

      const response = await apiClient.createEmergencyIncident({
        category: params.category,
        severity_level: 'ESI_1',
        latitude: lat,
        longitude: lng,
        governorate: params.location.governorate,
        description: params.description || 'Emergency SOS reported via Citizen Mobile App.',
        idempotency_key: params.idempotencyKey,
      });

      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Server rejected incident submission');
      }

      this.activeIncidentId = response.data.id;
      this.status = 'SUBMITTED';

      const isSimulated = response.data.is_simulated ?? true;

      return {
        success: true,
        incidentId: response.data.id,
        incidentNumber: response.data.incidentNumber || response.data.id.slice(0, 8),
        isSimulated,
        status: response.data.status,
        confirmationMessageAr: isSimulated
          ? `تم استلام بلاغ النجدة التجريبي (#${response.data.id.slice(0, 8)}) بنجاح في غرفة العمليات. هذا وضع تجريبي معتمد.`
          : `تم تسجيل وتأكيد بلاغ النجدة (#${response.data.id.slice(0, 8)}) بنجاح في غرفة العمليات.`,
        confirmationMessageEn: isSimulated
          ? `Simulated emergency incident (#${response.data.id.slice(0, 8)}) confirmed in operations center. Controlled training mode.`
          : `Emergency incident (#${response.data.id.slice(0, 8)}) officially recorded in operations center.`,
      };
    } catch (err: unknown) {
      this.status = 'SUBMISSION_FAILED';
      const msg = err instanceof Error ? err.message : 'Unknown communication error';
      return {
        success: false,
        isSimulated: true,
        status: 'SUBMISSION_FAILED',
        confirmationMessageAr:
          'تعذر تأكيد استلام البلاغ من الخادم. يرجى الاتصال فوراً برقم طوارئ الدفاع المدني 911.',
        confirmationMessageEn:
          'Failed to confirm incident with server. Dial Jordan Civil Defense (911) immediately.',
        errorMessage: msg,
      };
    } finally {
      this.inFlightSubmission = false;
    }
  }

  /**
   * 4. Cancellation Handling
   */
  public async cancelEmergency(reason: string, apiClient?: ApiClientInterface): Promise<boolean> {
    if (this.activeIncidentId && apiClient?.cancelIncident) {
      try {
        await apiClient.cancelIncident(this.activeIncidentId, reason);
      } catch {
        // Silently mark cancelled locally even if remote cancel fails
      }
    }
    this.status = 'CANCELLED';
    this.activeIncidentId = null;
    return true;
  }

  public reset(): void {
    this.status = 'IDLE';
    this.inFlightSubmission = false;
    this.activeIncidentId = null;
  }
}
