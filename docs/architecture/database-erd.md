# MED-RESCUE: Database Entity-Relationship Diagram (ERD)

This document provides the complete Entity-Relationship Diagram for the MED-RESCUE PostgreSQL + PostGIS database covering all 32 required entities grouped across 6 architectural domains.

---

## 1. Complete Database ERD

```mermaid
erDiagram
    %% ==========================================
    %% 1. IDENTITY DOMAIN
    %% ==========================================
    users ||--o| citizen_profiles : "has"
    users ||--o| responder_profiles : "has"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "granted_to"
    roles ||--o{ permissions : "defines"
    organizations ||--o{ organization_members : "employs"
    users ||--o{ organization_members : "belongs_to"
    responder_profiles ||--o{ responder_credentials : "holds"
    organizations ||--o{ healthcare_facilities : "operates"

    %% ==========================================
    %% 2. MEDICAL FACILITIES DOMAIN
    %% ==========================================
    healthcare_facilities ||--o{ facility_services : "provides"
    healthcare_facilities ||--o{ facility_operating_hours : "schedules"
    healthcare_facilities ||--o{ facility_contacts : "lists"
    healthcare_facilities ||--o{ facility_verification_records : "verified_by"
    users ||--o{ facility_verification_records : "verifies"

    %% ==========================================
    %% 3. EMERGENCY INCIDENT DOMAIN
    %% ==========================================
    users ||--o{ incidents : "submits"
    incidents ||--|| incident_locations : "located_at"
    incidents ||--o{ incident_assignments : "dispatches"
    responder_profiles ||--o{ incident_assignments : "receives"
    incidents ||--o{ incident_status_history : "transitions"
    users ||--o{ incident_status_history : "audits_transition"
    responder_profiles ||--o{ responder_locations : "streams_gps"
    incidents ||--o{ responder_locations : "associated_with"
    incidents ||--o{ incident_notes : "contains"
    users ||--o{ incident_notes : "authors"

    %% ==========================================
    %% 4. MEDICAL CONTENT DOMAIN
    %% ==========================================
    first_aid_categories ||--o{ first_aid_articles : "categorizes"
    first_aid_articles ||--o{ medical_reviews : "audited_by"
    medical_reviewers ||--o{ medical_reviews : "conducts"
    users ||--|| medical_reviewers : "qualifies"
    first_aid_articles ||--o{ content_versions : "versions"

    %% ==========================================
    %% 5. PRIVACY & PDPL DOMAIN
    %% ==========================================
    users ||--o{ consent_records : "grants"
    users ||--o{ privacy_requests : "initiates"

    %% ==========================================
    %% 6. SYSTEM & AUDIT DOMAIN
    %% ==========================================
    users ||--o{ audit_logs : "triggers"
    users ||--o{ device_sessions : "authenticates"
    users ||--o{ notifications : "receives"

    %% ==========================================
    %% ENTITY DEFINITIONS & CORE ATTRIBUTES
    %% ==========================================
    users {
        uuid id PK
        varchar phone UK
        varchar email UK
        varchar password_hash
        boolean is_active
        boolean is_verified
        varchar preferred_locale
        timestamptz created_at
    }

    citizen_profiles {
        uuid id PK
        uuid user_id FK
        varchar first_name
        varchar last_name
        date date_of_birth
        varchar blood_type
        varchar emergency_contact_phone
        text known_allergies_encrypted
    }

    responder_profiles {
        uuid id PK
        uuid user_id FK
        varchar national_id_hash UK
        varchar national_id_masked
        varchar profession
        varchar license_number UK
        boolean is_on_duty
        int operating_radius_meters
        varchar verification_status
    }

    responder_credentials {
        uuid id PK
        uuid responder_profile_id FK
        varchar issuing_authority
        varchar certificate_type
        varchar document_reference_hash
        date issued_date
        date expiry_date
    }

    organizations {
        uuid id PK
        varchar name_ar
        varchar name_en
        varchar org_type
        varchar code UK
        boolean is_active
    }

    healthcare_facilities {
        uuid id PK
        uuid organization_id FK
        varchar name_ar
        varchar name_en
        varchar facility_type
        varchar governorate
        numeric latitude
        numeric longitude
        geometry geom
        varchar operating_status
        boolean has_emergency_room
        boolean is_24_7
    }

    incidents {
        uuid id PK
        varchar idempotency_key UK
        uuid citizen_user_id FK
        varchar status
        varchar category
        varchar severity_level
        varchar governorate
        uuid assigned_responder_id FK
        varchar cdd_reference_number
        timestamptz resolved_at
    }

    incident_locations {
        uuid id PK
        uuid incident_id FK
        numeric latitude
        numeric longitude
        geometry geom
        numeric accuracy_meters
        varchar landmark_ar
    }

    responder_locations {
        uuid id PK
        uuid responder_profile_id FK
        uuid incident_id FK
        numeric latitude
        numeric longitude
        geometry geom
        numeric speed_kmh
        timestamptz recorded_at
    }

    audit_logs {
        uuid id PK
        uuid actor_user_id FK
        varchar action
        varchar resource_type
        varchar resource_id
        jsonb old_state
        jsonb new_state
        varchar correlation_id
        timestamptz timestamp
    }
```
