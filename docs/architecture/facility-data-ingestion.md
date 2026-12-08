# MED-RESCUE Jordan Medical Facility Data Ingestion Pipeline

## 1. Architectural Overview

The **Controlled Medical Facility Data Ingestion Pipeline** provides a secure, audited, and strictly validated mechanism for importing geospatial healthcare facility datasets into MED-RESCUE Jordan.

Medical emergencies depend on accurate, verified data. Erroneous coordinates, fabricated capabilities, or unverified listings could divert patients in critical conditions. To eliminate these risks, the ingestion pipeline adheres to an uncompromising principle:

> **The Zero-Auto-Verification Mandate:** No imported record ever goes live or is marked verified automatically. All imported records enter an isolated staging area (`facility_staging_records`) where human clinical or administrative review is mandatory prior to promotion to the live `healthcare_facilities` registry.

```mermaid
flowchart TD
    A[Public/Authorized Dataset: CSV / GeoJSON] --> B[Ingestion Service Parser]
    B --> C{Validation Engine}
    C -- Fails Validation --> D[Staging Record: Status REJECTED]
    C -- Passes Validation --> E{Spatial & Name Duplicate Detection}
    E -- Proximity <= 100m + Name Match --> F[Staging Record: Status DUPLICATE]
    E -- Unique Record --> G[Staging Record: Status PENDING_REVIEW]
    D --> H[Import Batch Summary & Audit Trail]
    F --> H
    G --> H
    H --> I{Clinical / Administrative Review}
    I -- Reject with Reason --> J[Staging: REJECTED]
    I -- Approve & Verify --> K[Live HealthcareFacility Created: is_verified=True]
    K --> L[FacilityChangeHistory Logged]
    K --> M[System AuditLog Recorded]
```

---

## 2. Controlled Ingestion Principles

### 2.1 Authorized Sourcing & Licensing

- **Public & Licensed Only:** Only datasets with documented open government licenses (e.g., _Open Government Data License Jordan_, _Creative Commons Attribution 4.0 International / CC-BY-4.0_, or direct Ministry of Health / Royal Medical Services agreements) are accepted.
- **Strict No-Scraping Rule:** The pipeline explicitly forbids scraping commercial directories, private health portals, or restricted government portals.
- **Mandatory Metadata:** Every batch must record `source_name` and `source_license`.

### 2.2 Geographic Territory Validation

Coordinates are strictly validated against the official geographical extent of the Hashemite Kingdom of Jordan:

- **Latitude Range:** $29.18^\circ\text{ N}$ to $33.38^\circ\text{ N}$
- **Longitude Range:** $34.95^\circ\text{ E}$ to $39.30^\circ\text{ E}$

Any record with coordinates falling outside these bounds (e.g., Cairo, Damascus, London) is rejected into staging error logs.

### 2.3 Official Taxonomies

#### Approved Jordanian Governorates (12)

`Amman`, `Zarqa`, `Irbid`, `Aqaba`, `Mafraq`, `Jerash`, `Ajloun`, `Balqa`, `Madaba`, `Karak`, `Tafilah`, `Maan`.

#### Approved Facility Categories

- `EMERGENCY_HOSPITAL`: Accredited 24/7 emergency departments with trauma stabilization.
- `PUBLIC_HOSPITAL`: Ministry of Health or military general hospitals.
- `PRIVATE_HOSPITAL`: Accredited private healthcare centers and hospitals.
- `COMPREHENSIVE_CENTER`: Jordanian comprehensive primary healthcare clinics.
- `PRIMARY_CENTER`: Rural or neighborhood primary healthcare clinics.
- `PHARMACY_24_7`: Licensed on-call community pharmacies.
- `POISON_CENTER`: National toxicology consultation centers.

---

## 3. Duplicate Detection Engine

Duplicate detection operates on a two-tier spatial and semantic heuristic:

1. **Spatial Proximity:** Uses Haversine spherical distance with an indexing bounding box $\Delta \approx 100\text{ meters}$ ($\sim 0.0009^\circ$).
2. **Bilingual Semantic Normalization:**
   - **Arabic Text Normalization:** Strips Tashkeel (diacritics: `َ, ُ, ِ, ْ, ّ`), standardizes Alef variants (`أ, إ, آ` $\to$ `ا`), converts Taa Marbuta (`ة` $\to$ `ه`), and maps Alef Maqsura (`ى` $\to$ `ي`).
   - **English Text Normalization:** Case-folded trimming.
3. **Outcome:** If an existing live facility is found within $100\text{ m}$ sharing normalized name equality, the staging candidate is flagged as `DUPLICATE` with `duplicate_of_id` pointing to the existing entity.

---

## 4. Administrative Review & Change History

### 4.1 Staging State Machine

```mermaid
stateDiagram-v2
    [*] --> Staged: Ingest Dataset
    Staged --> PENDING_REVIEW: Valid & Unique
    Staged --> DUPLICATE: Matched Existing Facility (<=100m)
    Staged --> REJECTED: Validation Failure / Coordinate Out of Bounds

    PENDING_REVIEW --> APPROVED: Clinical Reviewer Approval
    PENDING_REVIEW --> REJECTED: Clinical Reviewer Rejection
    DUPLICATE --> APPROVED: Reviewer Confirms Separate Facility
    DUPLICATE --> REJECTED: Reviewer Confirms Redundant

    APPROVED --> [*]: Promoted to Live Facility + Change History Logged
    REJECTED --> [*]: Preserved in Audit Trail
```

### 4.2 Append-Only Change History (`facility_change_history`)

Upon promotion of a staging record to `healthcare_facilities`, an immutable history record is created:

- `facility_id`: Reference to newly promoted live facility.
- `changed_by_user_id`: Administrator or clinical supervisor who reviewed and approved the record.
- `change_type`: `"IMPORT_CREATION"`.
- `old_values`: `null` (for new creations) or previous attribute values.
- `new_values`: Snapshot of name, type, governorate, coordinates, and `is_verified: true`.
- `change_reason`: Documented accreditation rationale or review notes.
- `created_at`: UTC timestamp.

Additionally, an append-only system `AuditLog` entry is written with `action: "facility:import_approve"`.

---

## 5. API Endpoints Specification

All ingestion endpoints require `SYSTEM_ADMIN` role authorization via JWT Bearer authentication:

| Method | Endpoint                                         | Description                                     |
| :----- | :----------------------------------------------- | :---------------------------------------------- |
| `POST` | `/api/v1/facilities/ingest`                      | Ingest CSV or GeoJSON dataset into staging      |
| `GET`  | `/api/v1/facilities/ingest/batches`              | List import batches with validation statistics  |
| `GET`  | `/api/v1/facilities/ingest/batches/{id}/records` | List staged facilities for human review         |
| `POST` | `/api/v1/facilities/ingest/records/{id}/approve` | Promote staged record to verified live facility |
| `POST` | `/api/v1/facilities/ingest/records/{id}/reject`  | Reject staged record with documented reason     |

---

## 6. Synthetic Sample Datasets

Synthetic development datasets are supplied under `backend/app/data/`:

1. **`sample_jordan_facilities.csv`**: Realistic facility records covering Amman, Irbid, Zarqa, Aqaba, and Balqa governorates with bilingual naming, coordinate positioning, 24/7 indicators, and verified emergency phone contacts.
2. **`sample_jordan_facilities.geojson`**: GeoJSON FeatureCollection containing Point geometries for major regional hospitals (Jordan University Hospital, King Abdullah University Hospital, Prince Hashem Military Hospital).

---

## 7. Verification & Automated Test Coverage

The ingestion pipeline is comprehensively tested in `backend/tests/test_facility_ingestion.py`:

- [x] CSV dataset parsing and header normalization.
- [x] GeoJSON FeatureCollection parsing and coordinate extraction.
- [x] Malformed GeoJSON and empty geometry rejection.
- [x] Strict Jordan bounding box coordinate enforcement.
- [x] Facility category taxonomy enforcement.
- [x] Jordanian governorate validation.
- [x] Spatial proximity and normalized name duplicate detection ($\le 100\text{ m}$).
- [x] Strict Zero-Auto-Verification rule (all imported records start unverified).
- [x] Administrative approval workflow promoting staging records to live `HealthcareFacility`.
- [x] Automatic creation of `FacilityContact` records for emergency phone lines.
- [x] Append-only `FacilityChangeHistory` and system `AuditLog` creation upon approval.
- [x] Administrative rejection workflow with documented rationale.
- [x] Parsing of synthetic sample CSV and GeoJSON files.
- [x] RBAC enforcement guaranteeing citizen and responder principals cannot access ingest endpoints.
