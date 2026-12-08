import type {
  ApiResponseEnvelope,
  SystemHealthStatus,
  AuthTokens,
  UserProfile,
  HealthcareFacility,
  EmergencyIncident,
  FirstAidGuide,
  PrivacyPreferences,
  EmergencyContact,
  EmergencyMedicalInfo,
  ResponderProfile,
  IncidentOperationalStatus,
  IncidentNote,
  ResponderLocationTelemetry,
} from '@med-rescue/shared-types';

export interface ApiClientConfig {
  baseUrl: string;
  authToken?: () => Promise<string | null> | string | null;
  timeoutMs?: number;
}

export class MedRescueApiClient {
  private readonly baseUrl: string;
  private readonly getAuthToken?: () => Promise<string | null> | string | null;
  private readonly timeoutMs: number;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.getAuthToken = config.authToken;
    this.timeoutMs = config.timeoutMs ?? 10000;
  }

  public async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponseEnvelope<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const headers = new Headers(options.headers);

    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');

    if (this.getAuthToken) {
      const token = await this.getAuthToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const json = (await response.json()) as ApiResponseEnvelope<T>;
      return json;
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        success: false,
        data: null,
        error: {
          code: isAbort ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
          message: isAbort
            ? 'Emergency service request timed out'
            : 'Unable to connect to MED-RESCUE servers. If this is an emergency, please dial 911 immediately.',
        },
        timestamp: new Date().toISOString(),
        correlationId: `client-${Date.now()}`,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // System
  public async getHealth(): Promise<ApiResponseEnvelope<SystemHealthStatus>> {
    return this.request<SystemHealthStatus>('/health');
  }

  // Authentication
  public async requestOtp(
    phoneNumber: string,
    channel: 'SMS' | 'WHATSAPP' = 'SMS',
  ): Promise<ApiResponseEnvelope<{ message: string; expiresInSeconds: number }>> {
    return this.request('/api/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phone_number: phoneNumber, channel }),
    });
  }

  public async verifyOtp(
    phoneNumber: string,
    otpCode: string,
    deviceInfo: { deviceId: string; platform: 'ANDROID' | 'IOS' | 'WEB_ADMIN'; appVersion: string },
  ): Promise<ApiResponseEnvelope<AuthTokens>> {
    return this.request('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        phone_number: phoneNumber,
        otp_code: otpCode,
        device_id: deviceInfo.deviceId,
        device_platform: deviceInfo.platform,
        app_version: deviceInfo.appVersion,
      }),
    });
  }

  public async refreshTokens(refreshToken: string): Promise<ApiResponseEnvelope<AuthTokens>> {
    return this.request('/api/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  }

  public async logout(): Promise<ApiResponseEnvelope<{ message: string }>> {
    return this.request('/api/v1/auth/logout', {
      method: 'POST',
    });
  }

  public async getProfile(): Promise<ApiResponseEnvelope<UserProfile>> {
    return this.request('/api/v1/auth/me');
  }

  // Facilities
  public async getFacilities(params?: {
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
    governorate?: string;
    type?: string;
  }): Promise<ApiResponseEnvelope<HealthcareFacility[]>> {
    const query = new URLSearchParams();
    if (params?.latitude !== undefined) query.set('lat', params.latitude.toString());
    if (params?.longitude !== undefined) query.set('lng', params.longitude.toString());
    if (params?.radiusKm !== undefined) query.set('radius_km', params.radiusKm.toString());
    if (params?.governorate) query.set('governorate', params.governorate);
    if (params?.type) query.set('type', params.type);

    const qs = query.toString();
    return this.request<HealthcareFacility[]>(`/api/v1/facilities${qs ? `?${qs}` : ''}`);
  }

  public async getNearbyFacilities(params: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
    type?: string;
    emergencyOnly?: boolean;
    limit?: number;
  }): Promise<ApiResponseEnvelope<HealthcareFacility[]>> {
    const query = new URLSearchParams();
    query.set('lat', params.latitude.toString());
    query.set('lng', params.longitude.toString());
    if (params.radiusKm !== undefined) query.set('radius_km', params.radiusKm.toString());
    if (params.type) query.set('type', params.type);
    if (params.emergencyOnly) query.set('emergency_only', 'true');
    if (params.limit !== undefined) query.set('limit', params.limit.toString());

    return this.request<HealthcareFacility[]>(`/api/v1/facilities/nearby?${query.toString()}`);
  }

  public async searchFacilities(params: {
    query: string;
    governorate?: string;
    type?: string;
    limit?: number;
  }): Promise<ApiResponseEnvelope<HealthcareFacility[]>> {
    const query = new URLSearchParams();
    query.set('q', params.query);
    if (params.governorate) query.set('governorate', params.governorate);
    if (params.type) query.set('type', params.type);
    if (params.limit !== undefined) query.set('limit', params.limit.toString());

    return this.request<HealthcareFacility[]>(`/api/v1/facilities/search?${query.toString()}`);
  }

  public async getFacilityCategories(): Promise<
    ApiResponseEnvelope<
      Array<{
        code: string;
        name_ar: string;
        name_en: string;
        description_ar: string;
        description_en: string;
        icon_name: string;
        count: number;
      }>
    >
  > {
    return this.request('/api/v1/facilities/categories');
  }

  public async getFacility(facilityId: string): Promise<ApiResponseEnvelope<HealthcareFacility>> {
    return this.request<HealthcareFacility>(`/api/v1/facilities/${facilityId}`);
  }

  // Incidents / Emergency SOS
  public async createEmergencyIncident(payload: {
    category: string;
    severity_level: string;
    latitude: number;
    longitude: number;
    governorate: string;
    description?: string;
  }): Promise<ApiResponseEnvelope<EmergencyIncident>> {
    return this.request<EmergencyIncident>('/api/v1/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public async getIncident(incidentId: string): Promise<ApiResponseEnvelope<EmergencyIncident>> {
    return this.request<EmergencyIncident>(`/api/v1/incidents/${incidentId}`);
  }

  // First Aid Articles
  public async getFirstAidGuides(
    category?: string,
    search?: string,
  ): Promise<ApiResponseEnvelope<FirstAidGuide[]>> {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (search) params.set('q', search);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<FirstAidGuide[]>(`/api/v1/first-aid/articles${qs}`);
  }

  public async getFirstAidArticle(slug: string): Promise<ApiResponseEnvelope<FirstAidGuide>> {
    return this.request<FirstAidGuide>(`/api/v1/first-aid/articles/${slug}`);
  }

  public async getFirstAidCategories(): Promise<
    ApiResponseEnvelope<
      Array<{
        id: string;
        code: string;
        name_ar: string;
        name_en: string;
        icon_name: string;
        display_order: number;
        article_count: number;
      }>
    >
  > {
    return this.request('/api/v1/first-aid/categories');
  }

  // Profile preferences
  public async updatePrivacyPreferences(
    prefs: PrivacyPreferences,
  ): Promise<ApiResponseEnvelope<PrivacyPreferences>> {
    return this.request<PrivacyPreferences>('/api/v1/users/privacy', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  }

  public async updateEmergencyContacts(
    contacts: EmergencyContact[],
  ): Promise<ApiResponseEnvelope<EmergencyContact[]>> {
    return this.request<EmergencyContact[]>('/api/v1/users/emergency-contacts', {
      method: 'PUT',
      body: JSON.stringify(contacts),
    });
  }

  public async updateMedicalInfo(
    medicalInfo: EmergencyMedicalInfo,
  ): Promise<ApiResponseEnvelope<EmergencyMedicalInfo>> {
    return this.request<EmergencyMedicalInfo>('/api/v1/users/medical-info', {
      method: 'PUT',
      body: JSON.stringify(medicalInfo),
    });
  }

  // Responder Field Operations (Accredited Verified Responders)
  public async getResponderDashboard(): Promise<
    ApiResponseEnvelope<{
      status: string;
      responder_id: string;
      assigned_active_incidents: number;
      profile?: ResponderProfile;
    }>
  > {
    return this.request('/api/v1/responder/dashboard');
  }

  public async toggleResponderDuty(isOnDuty?: boolean): Promise<
    ApiResponseEnvelope<{
      is_on_duty: boolean;
      responder_id: string;
      updated_at: string;
    }>
  > {
    return this.request('/api/v1/responder/duty/toggle', {
      method: 'POST',
      body: JSON.stringify({ is_on_duty: isOnDuty }),
    });
  }

  public async updateIncidentStatus(
    incidentId: string,
    toStatus: IncidentOperationalStatus,
    expectedVersion?: number,
    notes?: string,
  ): Promise<ApiResponseEnvelope<EmergencyIncident>> {
    return this.request<EmergencyIncident>(`/api/v1/incidents/${incidentId}/status`, {
      method: 'POST',
      body: JSON.stringify({
        to_status: toStatus,
        expected_version: expectedVersion,
        notes: notes || `Field transition to ${toStatus}`,
      }),
    });
  }

  public async listAssignedIncidents(): Promise<ApiResponseEnvelope<EmergencyIncident[]>> {
    return this.request<EmergencyIncident[]>('/api/v1/incidents?status=ASSIGNED');
  }

  public async addIncidentNote(
    incidentId: string,
    noteType: 'OPERATIONAL' | 'HANDOVER_RECORD' | 'FIRST_AID_ACTION' | 'DISPATCHER_LOG',
    content: string,
  ): Promise<ApiResponseEnvelope<IncidentNote>> {
    return this.request<IncidentNote>(`/api/v1/incidents/${incidentId}/notes`, {
      method: 'POST',
      body: JSON.stringify({
        note_type: noteType,
        content,
      }),
    });
  }

  public async getIncidentNotes(incidentId: string): Promise<ApiResponseEnvelope<IncidentNote[]>> {
    return this.request<IncidentNote[]>(`/api/v1/incidents/${incidentId}/notes`);
  }

  public async submitResponderTelemetry(
    telemetry: ResponderLocationTelemetry,
  ): Promise<ApiResponseEnvelope<{ success: boolean; recordedAt: string }>> {
    return this.request('/api/v1/responder/telemetry', {
      method: 'POST',
      body: JSON.stringify(telemetry),
    });
  }
}
