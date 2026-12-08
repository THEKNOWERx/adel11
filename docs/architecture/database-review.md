# MED-RESCUE: Independent Database Architecture Audit & Review

**Audit Date**: 2026-11-18  
**Auditor Role**: Senior Healthcare & Geospatial Database Architect  
**Target Environment**: PostgreSQL 16 + PostGIS 3.4 / SQLAlchemy 2.0 / Alembic 1.18  
**Audit Scope**: All 32 entities, migrations, indexes, constraints, tenant boundaries, and Jordan PDPL compliance.

---

## 1. Executive Summary

An exhaustive independent database audit was performed across the complete MED-RESCUE database implementation. The database metadata defines 32 entities partitioned into 6 architectural domains.

The initial review identified **5 critical architectural and performance vulnerabilities**:

1. Multiple unindexed foreign key columns causing risks of table locks and sequential scans during cascade operations.
2. An ambiguous join relationship in SQLAlchemy between `User` and `ResponderProfile` caused by dual foreign key paths (`user_id` and `verified_by_user_id`).
3. Absence of tenant destination facility linking on emergency incidents, creating a cross-organization data leakage vulnerability for hospital ER intake desks.
4. Missing check constraints on `incident_status_history` (`from_status` and `to_status`), permitting invalid states in the immutable audit trail.
5. Missing partial unique constraint on active user consent records, allowing duplicate active consents under Jordan PDPL.

**All verified issues have been remediated, synchronized across SQLAlchemy models and Alembic migrations, and validated with an expanded automated test suite (10/10 tests passing).**

---

## 2. Comprehensive Audit Findings Across 10 Areas

### 1. Missing Foreign Keys

- **Finding**: Initial schema lacked a link between `incidents` and receiving emergency hospitals (`healthcare_facilities`).
- **Impact**: Hospital ER coordinators had no foreign key path to filter incoming emergencies, risking either blind ER intake or over-broad cross-hospital queries.
- **Status**: **FIXED**. Added `destination_facility_id` (FK to `healthcare_facilities.id`, `ON DELETE SET NULL`, indexed).

### 2. Missing Indexes

- **Finding**: 12 foreign key columns and query paths lacked explicit B-Tree indexes:
  - `incidents.assigned_responder_id`
  - `incidents.destination_facility_id`
  - `incidents.resolved_at` (required for retention cleanup)
  - `incident_status_history.changed_by_user_id`
  - `responder_locations.incident_id`
  - `incident_notes.author_user_id`
  - `facility_contacts.facility_id`
  - `facility_verification_records.facility_id`
  - `facility_verification_records.verified_by_user_id`
  - `first_aid_articles.category_id`
  - `medical_reviews.article_id`
  - `medical_reviews.reviewer_id`
  - `citizen_profiles.user_id`
  - `responder_profiles.user_id`
  - `responder_profiles.verified_by_user_id`
  - `responder_credentials.responder_profile_id`
- **Impact**: In PostgreSQL, deleting or updating parent rows requires sequential scans on child tables when foreign keys are unindexed; queries filtering by responder or facility suffered $O(N)$ table scans.
- **Status**: **FIXED**. Explicit indexes created in both models and migration `0001_initial_schema.py`.

### 3. Incorrect Relationships

- **Finding**: SQLAlchemy mapper configuration failed with:
  `Could not determine join condition between parent/child tables on relationship User.responder_profile - there are multiple foreign key paths linking the tables.`
- **Root Cause**: `ResponderProfile` references `users.id` via both `user_id` and `verified_by_user_id`.
- **Status**: **FIXED**. Disambiguated in `User.responder_profile` using `foreign_keys="ResponderProfile.user_id"`.

### 4. Insecure Data Retention

- **Finding**: Purging expired coordinates of resolved incidents (> 30 days) required scanning the `incidents` table without an index on `resolved_at`.
- **Status**: **FIXED**. Added index on `incidents.resolved_at`. Retained 24-hour hard purge policy on `responder_locations.recorded_at` (indexed).

### 5. Missing Geographic Indexes

- **Finding**: Verified that all spatial geometry columns (`healthcare_facilities.geom`, `incident_locations.geom`, `responder_locations.geom`) possess native GiST spatial indexes (`USING GIST`) in both declarative metadata and migration DDL.
- **Status**: **VERIFIED CLEAN**. 0 missing spatial indexes.

### 6. Sensitive Information Exposure

- **Finding**: Verified that zero raw passwords or plaintext national IDs exist in the schema:
  - Passwords: `password_hash` (Argon2id / bcrypt).
  - National IDs: SHA-256 hash `national_id_hash` for deduplication; `national_id_masked` for UI.
  - Allergies: AES-256 encrypted `known_allergies_encrypted`.
  - Refresh Tokens: SHA-256 hash `refresh_token_hash`.
  - Push Tokens: SHA-256 hash `push_token_hash`.
- **Status**: **VERIFIED CLEAN**.

### 7. Cross-Organization Data Leakage

- **Finding**: Facilities are partitioned by `organization_id`. Previously, `incidents` had no direct facility relationship, creating potential for dispatchers or hospital staff to view incidents outside their operational jurisdiction.
- **Status**: **FIXED**. `incidents.destination_facility_id` allows hospital-specific row-level security (RLS) scoping.

### 8. Migration Inconsistencies

- **Finding**: Checked all 32 tables and all columns between declarative models and migration `0001_initial_schema.py`.
- **Status**: **VERIFIED CLEAN**. 100% column, index, and check constraint parity.

### 9. Duplicate Records

- **Finding**: Users could theoretically grant multiple active consents for the same purpose if unconstrained.
- **Status**: **FIXED**. Added partial unique index `uq_user_active_consent` on `consent_records (user_id, consent_purpose)` where `is_granted = true AND revoked_at IS NULL`.

### 10. Incorrect Incident History Behavior

- **Finding**: `incident_status_history` lacked check constraints on `from_status` and `to_status`, permitting corrupted or out-of-order state strings in the audit trail.
- **Status**: **FIXED**. Added check constraints `ck_history_from_status` and `ck_history_to_status` enforcing valid FSM enum values.

---

## 3. Issues Remediated (Summary of Changes)

| File Affected                                        | Change Description                                                                                                                                                                                                                                                                              | Security / Operational Benefit                                                                                       |
| :--------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------- |
| `backend/app/models/identity.py`                     | Disambiguated `User.responder_profile` via `foreign_keys`; indexed `citizen_profiles.user_id`, `responder_profiles.user_id`, `verified_by_user_id`, and `responder_credentials.responder_profile_id`.                                                                                           | Eliminates ORM configuration failure; prevents sequential scans on user/responder joins.                             |
| `backend/app/models/facilities.py`                   | Indexed `facility_contacts.facility_id`, `facility_verification_records.facility_id`, and `verified_by_user_id`.                                                                                                                                                                                | Eliminates full table scans on facility telephone and verification lookups.                                          |
| `backend/app/models/emergency.py`                    | Added `destination_facility_id` to `incidents` (indexed); indexed `assigned_responder_id`, `resolved_at`, `changed_by_user_id`, `incident_locations.incident_id`, `responder_locations.incident_id`, and `incident_notes.author_user_id`; added check constraints on `incident_status_history`. | Prevents cross-organization data leakage; guarantees audit trail FSM integrity; enables fast 30-day retention purge. |
| `backend/app/models/content.py`                      | Indexed `first_aid_articles.category_id`, `medical_reviews.article_id`, and `medical_reviews.reviewer_id`.                                                                                                                                                                                      | Speeds up category-based article lookups and clinical review audits.                                                 |
| `backend/app/models/privacy.py`                      | Added partial unique index `uq_user_active_consent` on `(user_id, consent_purpose)`.                                                                                                                                                                                                            | Prevents duplicate active consent records under Jordan PDPL.                                                         |
| `backend/migrations/versions/0001_initial_schema.py` | Updated DDL to create `destination_facility_id`, all 16 missing foreign key indexes, check constraints on history, and partial unique consent index.                                                                                                                                            | Complete parity between migration script and SQLAlchemy models.                                                      |
| `backend/tests/test_database_schema.py`              | Added 4 automated audit tests: unindexed foreign keys check, incident history integrity, destination facility tenant link, and data minimization.                                                                                                                                               | Guarantees regression protection in continuous integration.                                                          |

---

## 4. Remaining Risks & Operational Recommendations

1. **PostGIS RAM Allocation**:
   - _Risk_: PostGIS spatial GiST index operations require sufficient working memory (`work_mem` and `shared_buffers`). Under heavy emergency load in urban Amman, undersized RAM can degrade KNN `<->` spatial searches.
   - _Recommendation_: Configure PostgreSQL with `shared_buffers = 25% RAM`, `work_mem >= 64MB`, and enable `max_parallel_workers_per_gather = 4`.

2. **Automated Ephemeral Retention Worker Daemon**:
   - _Risk_: If the automated retention worker service crashes, ephemeral `responder_locations` records could accumulate beyond the 24-hour statutory limit.
   - _Recommendation_: Deploy a redundant cron job or PostgreSQL pg_cron extension calling `DELETE FROM responder_locations WHERE recorded_at < NOW() - INTERVAL '24 hours'` directly within the database engine.

3. **Multi-AZ Database Failover Latency**:
   - _Risk_: Streaming replication failover between primary and standby in AWS me-central-1 (or Jordan sovereign cloud) requires up to 30 seconds.
   - _Recommendation_: Deploy PgBouncer in transaction pooling mode to buffer in-flight emergency queries during failover transitions.

---

## 5. Migration Status

- **Migration Head**: `0001_initial_schema`
- **Reversibility**: Verified complete `downgrade()` implementation dropping all 32 tables in exact reverse topological dependency order.
- **Test Suite Status**: 10 passed in 0.54s (`python -m pytest backend/tests/`).
