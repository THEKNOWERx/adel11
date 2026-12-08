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
  'citizen' | 'verified_responder' | 'dispatcher' | 'medical_supervisor' | 'system_admin';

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

/** Authentication Tokens & Session */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  userId: string;
  role: UserRole;
  sessionId: string;
}

/** User Profile */
export interface UserProfile {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  isPhoneVerified: boolean;
  nationalId?: string | null;
  preferredLanguage: SupportedLocale;
  createdAt: string;
}

/** Healthcare Facility Domain Model */
export interface HealthcareFacility {
  id: string;
  nameAr: string;
  nameEn: string;
  type: FacilityType;
  governorate: JordanGovernorate;
  addressAr: string;
  addressEn: string;
  latitude: number;
  longitude: number;
  phone: string;
  emergencyPhone?: string;
  isOpen247: boolean;
  emergencyServices: boolean;
  isVerified: boolean;
  distanceKm?: number;
}

/** Emergency Incident Submission & Status */
export interface EmergencyIncident {
  id: string;
  incidentNumber: string;
  category: string;
  severityLevel: EmergencySeverityLevel;
  governorate: JordanGovernorate;
  latitude: number;
  longitude: number;
  status: IncidentOperationalStatus;
  description?: string | null;
  citizenUserId?: string | null;
  assignedResponderId?: string | null;
  reportedAt: string;
}

/** Official First Aid Category Codes conforming to Jordan Civil Defense & MoH */
export type FirstAidCategoryCode =
  | 'cpr-cardiac'
  | 'choking'
  | 'severe-bleeding'
  | 'burns'
  | 'fractures'
  | 'seizures'
  | 'allergic-reactions'
  | 'stroke-warning'
  | 'unconsciousness'
  | 'road-traffic'
  | 'cpr'
  | 'bleeding'
  | 'poisoning';

/** Structured Step in a First Aid Clinical Guide */
export interface FirstAidStep {
  stepNumber: number;
  titleAr: string;
  titleEn: string;
  instructionAr: string;
  instructionEn: string;
  iconName?: string;
  timeSeconds?: number;
}

/** Accredited Medical Citation Reference */
export interface MedicalReference {
  title: string;
  organization: string;
  year?: number;
  url?: string;
}

/** Verified Medical Reviewer Registered with Jordan Medical Association */
export interface MedicalReviewerInfo {
  id: string;
  fullName: string;
  syndicateId: string;
  clinicalSpecialty: string;
  isActive: boolean;
}

/** First Aid Guide Item */
export interface FirstAidGuide {
  id: string;
  category: FirstAidCategoryCode;
  slug?: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  severityLevel: 'critical' | 'urgent' | 'moderate';
  targetAudience?: 'GENERAL_PUBLIC' | 'TRAINED_BYSTANDER' | 'FIRST_RESPONDER';
  emergencyWarningAr?: string;
  emergencyWarningEn?: string;
  steps?: FirstAidStep[];
  stepsAr: string[];
  stepsEn: string[];
  actionsToAvoidAr?: string[];
  actionsToAvoidEn?: string[];
  warningsAr: string[];
  warningsEn: string[];
  escalationInstructionsAr?: string;
  escalationInstructionsEn?: string;
  references?: MedicalReference[];
  reviewer?: MedicalReviewerInfo;
  reviewStatus?: 'DRAFT' | 'CLINICAL_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
  version?: number;
  verifiedByReviewer: boolean;
  lastReviewedAt: string;
}

/** Citizen Emergency Contact */
export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phoneNumber: string;
  isPrimary: boolean;
}

/** Citizen Emergency Medical ID */
export interface EmergencyMedicalInfo {
  bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'UNKNOWN';
  allergies?: string[];
  chronicConditions?: string[];
  currentMedications?: string[];
  organDonor?: boolean;
  notes?: string;
}

/** Privacy & Consent Preferences */
export interface PrivacyPreferences {
  shareLocationDuringEmergency: boolean;
  allowDiagnosticAnalytics: boolean;
  allowSmsNotifications: boolean;
  emergencyDataDisclosureConsent: boolean;
}

/** Responder Profession Specialization */
export type ResponderProfession =
  'PHYSICIAN' | 'NURSE' | 'PARAMEDIC' | 'EMT' | 'CERTIFIED_VOLUNTEER';

/** Responder Credential Verification Status */
export type ResponderVerificationStatus = 'PENDING' | 'VERIFIED' | 'SUSPENDED' | 'REJECTED';

/** Authorized Healthcare Organization Tenant Type */
export type OrganizationType =
  | 'MINISTRY_OF_HEALTH'
  | 'ROYAL_MEDICAL_SERVICES'
  | 'PRIVATE_HOSPITAL'
  | 'PHARMACY_CHAIN'
  | 'RED_CRESCENT'
  | 'DISPATCH_CENTER';

/** Credential / Syndicate License */
export interface ResponderCredential {
  id: string;
  certificateType: string;
  issuingAuthority: string;
  issuedDate: string;
  expiryDate?: string | null;
  isValid: boolean;
}

/** Verified Responder Profile */
export interface ResponderProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  nationalIdMasked: string;
  profession: ResponderProfession;
  licenseNumber: string;
  isOnDuty: boolean;
  operatingRadiusMeters: number;
  verificationStatus: ResponderVerificationStatus;
  organizationId?: string | null;
  organizationNameAr?: string;
  organizationNameEn?: string;
  organizationType?: OrganizationType;
  credentials?: ResponderCredential[];
}

/** Full Operational Lifecycle Status for Incidents */
export type IncidentOperationalStatus =
  | 'SUBMITTED'
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

/** Incident Note / Dispatch Communication Log (Zero sensitive clinical diagnosis) */
export interface IncidentNote {
  id: string;
  incidentId: string;
  authorUserId: string;
  authorName?: string;
  authorRole?: string;
  noteType: 'OPERATIONAL' | 'HANDOVER_RECORD' | 'FIRST_AID_ACTION' | 'DISPATCHER_LOG';
  content: string;
  createdAt: string;
}

/** Duty-Bound Responder Location Telemetry (Purged after 24h under Jordan PDPL) */
export interface ResponderLocationTelemetry {
  latitude: number;
  longitude: number;
  speedKmh?: number | null;
  bearingDegrees?: number | null;
  accuracyMeters?: number | null;
  recordedAt: string;
  isOnDuty: boolean;
  activeIncidentId?: string | null;
}

// ============================================================================
// On-Demand Medical Transport (ride-hailing model)
// Wire format mirrors the FastAPI schemas in backend/app/schemas/rides.py (snake_case).
// ============================================================================

export type MedicalServiceType = 'EMERGENCY_AMBULANCE' | 'PATIENT_TRANSPORT';

export type RidePhase =
  | 'SEARCHING'
  | 'MATCHED'
  | 'ARRIVING'
  | 'ARRIVED'
  | 'ON_TRIP'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';

export type TransportVehicleType = 'ALS_AMBULANCE' | 'BLS_AMBULANCE' | 'PATIENT_TRANSPORT_VAN';

export interface RideGeoPoint {
  latitude: number;
  longitude: number;
  label?: string | null;
}

export interface RideFareEstimateRequest {
  service_type: MedicalServiceType;
  pickup: RideGeoPoint;
  dropoff?: RideGeoPoint | null;
}

export interface RideFareEstimate {
  service_type: MedicalServiceType;
  currency: 'JOD';
  trip_distance_km: number;
  estimated_fare_jod: number;
  fare_breakdown: Record<string, number>;
  available_units: number;
  nearest_unit_eta_minutes: number | null;
  payment_method: 'CASH';
  disclaimer_ar: string;
  disclaimer_en: string;
}

export interface CreateRideRequestPayload extends RideFareEstimateRequest {
  category?: string;
  notes?: string | null;
  governorate?: string;
  scheduled_for?: string | null;
  idempotency_key?: string | null;
}

export interface RideAssignedUnit {
  responder_profile_id: string;
  display_name: string;
  profession: string;
  vehicle_type: TransportVehicleType | null;
  vehicle_plate: string | null;
  organization_name_ar: string | null;
  organization_name_en: string | null;
  latitude: number | null;
  longitude: number | null;
  location_updated_at: string | null;
}

export interface RideTracking {
  incident_id: string;
  status: IncidentOperationalStatus;
  phase: RidePhase;
  service_type: MedicalServiceType;
  pickup: RideGeoPoint;
  dropoff: RideGeoPoint | null;
  scheduled_for: string | null;
  trip_distance_km: number | null;
  estimated_fare_jod: number | null;
  final_fare_jod: number | null;
  payment_method: 'CASH';
  eta_minutes: number | null;
  unit: RideAssignedUnit | null;
  citizen_rating: number | null;
  created_at: string;
  version: number;
  is_simulated: boolean;
}

export interface RideDispatchOffer {
  offer_id: string;
  incident_id: string;
  service_type: MedicalServiceType;
  category: string;
  pickup: RideGeoPoint;
  dropoff: RideGeoPoint | null;
  distance_to_pickup_km: number;
  trip_distance_km: number | null;
  estimated_fare_jod: number | null;
  offered_at: string;
  expires_at: string;
  notes: string | null;
}
