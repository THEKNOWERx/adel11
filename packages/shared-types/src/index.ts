/**
 * MED-RESCUE Shared Domain Types
 * Shared across Mobile Apps, Web Admin Dashboard, and Backend API Client.
 */

/** Supported ISO 639-1 language codes in the Jordanian context */
export type SupportedLocale = 'ar' | 'en';

/** Geographical coordinate representation (WGS84 EPSG:4326) */
export interface Coordinates {
  latitude: number;
  longitude: number;
  altitudeMeters?: number | null;
  accuracyMeters?: number | null;
}

/** Standard Jordanian Administrative Governorates */
export type JordanGovernorate =
  | 'Amman'
  | 'Zarqa'
  | 'Irbid'
  | 'Aqaba'
  | 'Mafraq'
  | 'Jerash'
  | 'Ajloun'
  | 'Balqa'
  | 'Madaba'
  | 'Karak'
  | 'Tafilah'
  | 'Maan';

/** Healthcare Facility Categorization */
export type FacilityType =
  | 'emergency_hospital'
  | 'public_hospital'
  | 'private_hospital'
  | 'comprehensive_health_center'
  | 'primary_health_center'
  | 'pharmacy_24_7'
  | 'poison_control_center';

/** Standardized Emergency Severity Indicator Level (Triage reference only, not autonomous diagnosis) */
export type EmergencySeverityLevel = 'ESI_1' | 'ESI_2' | 'ESI_3' | 'ESI_4' | 'ESI_5';

/** User Role Hierarchy for Role-Based Access Control (RBAC) */
export type UserRole =
  | 'citizen'
  | 'verified_responder'
  | 'dispatcher'
  | 'medical_supervisor'
  | 'system_admin';

/** Standard API Response Envelope */
export interface ApiResponseEnvelope<T> {
  success: boolean;
  data: T | null;
  error: ApiErrorDetail | null;
  timestamp: string;
  correlationId: string;
}

/** Standard Error Detail */
export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: Record<string, unknown> | null;
}

/** Health check response */
export interface SystemHealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  environment: string;
  uptimeSeconds: number;
  database: 'connected' | 'disconnected';
  redis: 'connected' | 'disconnected';
}
