# MED-RESCUE: Database Schema & Entity Specification

This document provides the definitive data dictionary, constraint specifications, foreign key cascade behaviors, and multi-tenant isolation rules for the MED-RESCUE PostgreSQL + PostGIS database.

---

## 1. Schema Design Principles

1. **UUIDv4 Primary Keys**: All tables use random 128-bit Universally Unique Identifiers (`UUIDv4`), eliminating enumeration attacks and simplifying multi-region synchronization.
2. **PostGIS EPSG:4326 Geometries**: Spatial locations are stored as native `geometry(Point, 4326)` columns backed by GiST spatial indexing for high-performance proximity queries.
3. **Hard Data Fencing (Jordan Geographic Bounds)**: All coordinates are constrained by check constraints: `latitude >= 29.18 AND latitude <= 33.38 AND longitude >= 34.95 AND longitude <= 39.30`.
4. **Data Minimization & Jordan PDPL Compliance**:
   - Zero plaintext national IDs (stored as SHA-256 hash `national_id_hash` for deduplication and masked string `national_id_masked`).
   - Zero plaintext passwords or tokens (Argon2id password hashes, SHA-256 session/refresh token hashes).
   - Citizen health notes stored as AES-256 encrypted blobs (`known_allergies_encrypted`).
5. **Tenant Isolation**: Healthcare facilities and organization members are partitioned by `organization_id`, preventing unauthorized cross-hospital or cross-syndicate data manipulation.

---

## 2. Table Specifications by Domain

### A. Identity & Access Management (9 Tables)

#### 1. `users`

Central authentication identity for all actors (Citizens, Responders, Dispatchers, Admins).

- `id` (UUID, PK)
- `phone` (VARCHAR(20), UNIQUE, NOT NULL, INDEXED): Validated via regex for Jordanian formats (`+9627...` or `07...`).
- `email` (VARCHAR(255), UNIQUE, NULLABLE, INDEXED)
- `password_hash` (VARCHAR(255), NULLABLE): Argon2id or bcrypt hash; nullable for guest/OTP users.
- `is_active` (BOOLEAN, DEFAULT true)
- `is_verified` (BOOLEAN, DEFAULT false)
- `preferred_locale` (VARCHAR(5), DEFAULT 'ar'): Constrained to `'ar'` or `'en'`.
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### 2. `citizen_profiles`

Optional profile for citizens (emergency contacts and non-urgent health badges).

- `id` (UUID, PK)
- `user_id` (UUID, FK -> `users.id`, ON DELETE CASCADE, UNIQUE)
- `first_name`, `last_name` (VARCHAR(100), NOT NULL)
- `date_of_birth` (DATE, NULLABLE)
- `blood_type` (VARCHAR(5), NULLABLE): Constrained to standard blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`).
- `emergency_contact_phone`, `emergency_contact_name` (VARCHAR)
- `known_allergies_encrypted` (TEXT, NULLABLE): AES-256 encrypted payload.

#### 3. `responder_profiles`

Accredited medical responders and certified first-aid volunteers.

- `id` (UUID, PK)
- `user_id` (UUID, FK -> `users.id`, ON DELETE CASCADE, UNIQUE)
- `first_name`, `last_name` (VARCHAR(100), NOT NULL)
- `national_id_hash` (VARCHAR(64), UNIQUE, INDEXED): SHA-256 hash of Jordanian National ID.
- `national_id_masked` (VARCHAR(20), NOT NULL): Masked representation (e.g. `******1234`).
- `profession` (VARCHAR(50), NOT NULL): Constrained to `'PHYSICIAN'`, `'NURSE'`, `'PARAMEDIC'`, `'EMT'`, `'CERTIFIED_VOLUNTEER'`.
- `license_number` (VARCHAR(50), UNIQUE, NOT NULL): Syndicate or MoH registration ID.
- `is_on_duty` (BOOLEAN, DEFAULT false, INDEXED)
- `operating_radius_meters` (INTEGER, DEFAULT 5000): Constrained between 500m and 25,000m.
- `verification_status` (VARCHAR(20), DEFAULT 'PENDING', INDEXED): `'PENDING'`, `'VERIFIED'`, `'SUSPENDED'`, `'REJECTED'`.
- `verified_at` (TIMESTAMPTZ, NULLABLE)
- `verified_by_user_id` (UUID, FK -> `users.id`, ON DELETE SET NULL)

#### 4. `responder_credentials`

Official licensing certificates, Syndicate registrations, and ACLS/BLS credentials.

- `id` (UUID, PK)
- `responder_profile_id` (UUID, FK -> `responder_profiles.id`, ON DELETE CASCADE)
- `issuing_authority` (VARCHAR(100), NOT NULL)
- `certificate_type` (VARCHAR(50), NOT NULL)
- `document_reference_hash` (VARCHAR(64), NOT NULL)
- `issued_date` (DATE, NOT NULL)
- `expiry_date` (DATE, NULLABLE): Constrained `expiry_date >= issued_date`.
- `is_valid` (BOOLEAN, DEFAULT true)

#### 5. `organizations`

Healthcare organizations and syndicates (MoH, Royal Medical Services, Private Hospital Networks).

- `id` (UUID, PK)
- `name_ar`, `name_en` (VARCHAR(150), NOT NULL)
- `org_type` (VARCHAR(50), NOT NULL): `'MINISTRY_OF_HEALTH'`, `'ROYAL_MEDICAL_SERVICES'`, `'PRIVATE_HOSPITAL'`, `'PHARMACY_CHAIN'`, `'RED_CRESCENT'`, `'DISPATCH_CENTER'`.
- `code` (VARCHAR(50), UNIQUE, INDEXED)
- `is_active` (BOOLEAN, DEFAULT true)

#### 6. `organization_members`

Multi-tenant mapping associating users to healthcare organizations with roles.

- `id` (UUID, PK)
- `organization_id` (UUID, FK -> `organizations.id`, ON DELETE CASCADE)
- `user_id` (UUID, FK -> `users.id`, ON DELETE CASCADE)
- `membership_role` (VARCHAR(50), DEFAULT 'MEMBER'): `'ADMIN'`, `'DISPATCHER'`, `'SUPERVISOR'`, `'STAFF'`, `'MEMBER'`.
- `is_active` (BOOLEAN, DEFAULT true)
- Unique composite constraint: `(organization_id, user_id)`.

#### 7. `roles` & 8. `permissions` & 9. `user_roles`

Normalized Role-Based Access Control implementation.

- `roles`: `id`, `name` (UNIQUE), `description`.
- `permissions`: `id`, `role_id` (FK), `action`, `resource`. Unique: `(role_id, action, resource)`.
- `user_roles`: `id`, `user_id` (FK), `role_id` (FK). Unique: `(user_id, role_id)`.

---

### B. Medical Facilities Domain (5 Tables)

#### 10. `healthcare_facilities`

Authoritative directory of hospitals, health centers, and 24/7 pharmacies in Jordan.

- `id` (UUID, PK)
- `organization_id` (UUID, FK -> `organizations.id`, ON DELETE SET NULL, INDEXED): Tenant scoping.
- `name_ar`, `name_en` (VARCHAR(200), NOT NULL)
- `facility_type` (VARCHAR(50), NOT NULL, INDEXED): `'EMERGENCY_HOSPITAL'`, `'PUBLIC_HOSPITAL'`, `'PRIVATE_HOSPITAL'`, `'COMPREHENSIVE_CENTER'`, `'PRIMARY_CENTER'`, `'PHARMACY_24_7'`, `'POISON_CENTER'`.
- `governorate` (VARCHAR(50), NOT NULL, INDEXED): Constrained to Jordan's 12 Governorates.
- `latitude`, `longitude` (NUMERIC(10, 7), NOT NULL)
- `geom` (GEOMETRY(Point, 4326), NOT NULL): PostGIS spatial column with GiST index.
- `operating_status` (VARCHAR(30), DEFAULT 'NORMAL', INDEXED): `'NORMAL'`, `'HIGH_DEMAND'`, `'CRITICAL_DIVERT'`, `'CLOSED_TEMPORARY'`, `'UNVERIFIED'`.
- `has_emergency_room` (BOOLEAN, DEFAULT false, INDEXED)
- `has_trauma_center` (BOOLEAN, DEFAULT false)
- `is_24_7` (BOOLEAN, DEFAULT false, INDEXED)

#### 11. `facility_services`

Clinical service capabilities offered by the facility.

- `facility_id` (UUID, FK -> `healthcare_facilities.id`, ON DELETE CASCADE)
- `service_code` (VARCHAR(50), NOT NULL): `'ADULT_ICU'`, `'PEDIATRIC_ICU'`, `'EMERGENCY_TRIAGE'`, `'BURNS_UNIT'`, `'CATH_LAB'`, `'ANTIVENOM_SERUM'`, `'DIALYSIS'`, `'BLOOD_BANK'`, `'OXYGEN_SUPPLY'`.
- `is_available_24_7` (BOOLEAN, DEFAULT false)
- Unique: `(facility_id, service_code)`.

#### 12. `facility_operating_hours`

Weekly operating hours and rotating shifts.

- `facility_id` (UUID, FK -> `healthcare_facilities.id`, ON DELETE CASCADE)
- `day_of_week` (INTEGER, NOT NULL): 0 (Sunday) to 6 (Saturday).
- `open_time`, `close_time` (TIME, NULLABLE)
- `is_24_hours`, `is_closed` (BOOLEAN)
- Unique: `(facility_id, day_of_week)`.

#### 13. `facility_contacts`

Verified emergency phone desk hotlines.

- `facility_id` (UUID, FK -> `healthcare_facilities.id`, ON DELETE CASCADE)
- `contact_type` (VARCHAR(30), NOT NULL): `'EMERGENCY_DESK'`, `'AMBULANCE_INTAKE'`, `'POISON_HOTLINE'`, `'RECEPTION'`, `'PHARMACY_NIGHT_LINE'`.
- `phone_number` (VARCHAR(20), NOT NULL)
- `is_primary_emergency` (BOOLEAN, DEFAULT false)

#### 14. `facility_verification_records`

Audit trail of facility verification source and expiry.

- `facility_id` (UUID, FK -> `healthcare_facilities.id`, ON DELETE CASCADE)
- `verified_by_user_id` (UUID, FK -> `users.id`, ON DELETE RESTRICT)
- `verification_source` (VARCHAR(100), NOT NULL)
- `valid_until` (TIMESTAMPTZ, NOT NULL)

---

### C. Emergency Incident Domain (6 Tables)

#### 15. `incidents`

Master emergency assistance request record.

- `id` (UUID, PK)
- `idempotency_key` (VARCHAR(64), UNIQUE, INDEXED): Client-generated UUIDv4 preventing duplicate submission.
- `citizen_user_id` (UUID, FK -> `users.id`, ON DELETE SET NULL, INDEXED)
- `status` (VARCHAR(30), DEFAULT 'SUBMITTED', INDEXED): FSM state machine validation.
- `category` (VARCHAR(50), NOT NULL, INDEXED): Emergency category.
- `severity_level` (VARCHAR(20), DEFAULT 'ESI_2'): Triage indicator level.
- `governorate` (VARCHAR(50), NOT NULL, INDEXED)
- `assigned_responder_id` (UUID, FK -> `responder_profiles.id`, ON DELETE SET NULL)
- `cdd_reference_number` (VARCHAR(50), NULLABLE): Civil Defense 911 dispatch ticket reference.
- `resolved_at` (TIMESTAMPTZ, NULLABLE)

#### 16. `incident_locations`

Spatial coordinates of the emergency incident.

- `incident_id` (UUID, FK -> `incidents.id`, ON DELETE CASCADE, UNIQUE)
- `latitude`, `longitude` (NUMERIC(10, 7), NOT NULL)
- `geom` (GEOMETRY(Point, 4326), NOT NULL): GiST spatial index.
- `accuracy_meters` (NUMERIC(6, 2), NULLABLE)
- `landmark_ar` (VARCHAR(255), NULLABLE)

#### 17. `incident_assignments`

Proximity candidate alerts and responder response tracking.

- `incident_id` (UUID, FK -> `incidents.id`, ON DELETE CASCADE)
- `responder_profile_id` (UUID, FK -> `responder_profiles.id`, ON DELETE CASCADE)
- `assignment_status` (VARCHAR(30), DEFAULT 'OFFERED', INDEXED): `'OFFERED'`, `'ACCEPTED'`, `'DECLINED'`, `'TIMED_OUT'`, `'CANCELLED'`.
- `offered_at`, `responded_at` (TIMESTAMPTZ)
- `distance_meters_at_offer` (INTEGER, NOT NULL)
- Unique: `(incident_id, responder_profile_id)`.

#### 18. `incident_status_history`

Append-only immutable record of every incident transition.

- `incident_id` (UUID, FK -> `incidents.id`, ON DELETE CASCADE, INDEXED)
- `from_status` (VARCHAR(30), NULLABLE)
- `to_status` (VARCHAR(30), NOT NULL)
- `changed_by_user_id` (UUID, FK -> `users.id`, ON DELETE SET NULL)
- `reason` (VARCHAR(255), NULLABLE)
- `created_at` (TIMESTAMPTZ)

#### 19. `responder_locations`

Ephemeral GPS telemetry streamed during active transit.

- `responder_profile_id` (UUID, FK -> `responder_profiles.id`, ON DELETE CASCADE, INDEXED)
- `incident_id` (UUID, FK -> `incidents.id`, ON DELETE SET NULL)
- `geom` (GEOMETRY(Point, 4326), NOT NULL): GiST index.
- `recorded_at` (TIMESTAMPTZ, INDEXED): **Subject to automated 24-hour retention purge daemon.**

#### 20. `incident_notes`

Operational handover notes and factual field actions (strictly non-diagnostic).

- `incident_id` (UUID, FK -> `incidents.id`, ON DELETE CASCADE, INDEXED)
- `author_user_id` (UUID, FK -> `users.id`, ON DELETE RESTRICT)
- `note_type` (VARCHAR(30), DEFAULT 'OPERATIONAL'): `'OPERATIONAL'`, `'HANDOVER_RECORD'`, `'FIRST_AID_ACTION'`, `'DISPATCHER_LOG'`.
- `content` (TEXT, NOT NULL)

---

### D. Medical Content Domain (5 Tables)

- **21. `first_aid_categories`**: `id`, `code` (UNIQUE), `name_ar`, `name_en`, `icon_name`, `display_order`.
- **22. `first_aid_articles`**: `id`, `category_id` (FK), `slug` (UNIQUE), `title_ar`, `title_en`, `summary_ar`, `summary_en`, `content_markdown_ar`, `content_markdown_en`, `disclaimer_ar`, `current_version`, `is_published`.
- **23. `medical_reviewers`**: `id`, `user_id` (FK, UNIQUE), `syndicate_id` (UNIQUE), `clinical_specialty`, `is_active_reviewer`.
- **24. `medical_reviews`**: `id`, `article_id` (FK), `reviewer_id` (FK), `version_reviewed`, `review_status` (`'APPROVED'`, `'CHANGES_REQUIRED'`, `'REJECTED'`), `clinical_comments`, `reviewed_at`.
- **25. `content_versions`**: `id`, `article_id` (FK), `version_number`, `content_hash`, `bundle_etag`, `change_summary`. Unique: `(article_id, version_number)`.

---

### E. Privacy & Compliance Domain (3 Tables)

- **26. `consent_records`**: `id`, `user_id` (FK, INDEXED), `consent_purpose` (`'EMERGENCY_TELEMETRY'`, `'NON_URGENT_HEALTH_PROFILE'`, `'EMERGENCY_CONTACT_NOTIFY'`, `'ANONYMIZED_QUALITY_METRICS'`), `is_granted`, `granted_at`, `revoked_at`, `ip_address_hash`, `user_agent`.
- **27. `privacy_requests`**: `id`, `user_id` (FK, INDEXED), `request_type` (`'DATA_EXPORT'`, `'RIGHT_TO_ERASURE'`, `'RECTIFICATION'`, `'CONSENT_WITHDRAWAL'`), `status` (`'RECEIVED'`, `'UNDER_REVIEW'`, `'FULFILLED'`, `'REJECTED_LEGAL_OVERRIDE'`), `requested_at`, `completed_at`, `fulfillment_notes`.
- **28. `data_retention_records`**: `id`, `table_name` (UNIQUE), `retention_period_days`, `last_purged_at`, `records_purged_count`, `purge_status`.

---

### F. System & Telemetry Domain (4 Tables)

- **29. `audit_logs`**: `id`, `actor_user_id` (FK, INDEXED), `actor_role`, `action` (INDEXED), `resource_type` (INDEXED), `resource_id` (INDEXED), `old_state` (JSONB), `new_state` (JSONB), `correlation_id` (INDEXED), `ip_address_hash`, `timestamp` (INDEXED).
- **30. `device_sessions`**: `id`, `user_id` (FK, INDEXED), `device_fingerprint_hash`, `refresh_token_hash` (UNIQUE, INDEXED), `push_token_hash`, `device_platform` (`'IOS'`, `'ANDROID'`, `'WEB_ADMIN'`), `app_version`, `is_revoked` (INDEXED), `expires_at`.
- **31. `notifications`**: `id`, `user_id` (FK, INDEXED), `notification_type`, `priority` (`'LOW'`, `'STANDARD'`, `'HIGH'`, `'CRITICAL_VOIP'`), `title_ar`, `title_en`, `body_ar`, `body_en`, `payload` (JSONB), `is_read` (INDEXED), `read_at`.
- **32. `system_settings`**: `id`, `key` (UNIQUE, INDEXED), `value` (JSONB), `description`, `is_encrypted`.
