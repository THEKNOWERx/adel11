# MED-RESCUE: Database Data Classification & Governance Matrix

This document defines the security tiering, encryption policies, masking rules, and statutory retention periods under the **Jordan Personal Data Protection Law (PDPL No. 24 of 2023)** for all 32 tables in the MED-RESCUE database.

---

## 1. Security Classification Tiers

| Tier       | Sensitivity Level          | Definition                                                                                                 | Access Controls & Encryption                                                                             |
| :--------- | :------------------------- | :--------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| **Tier 1** | **Public**                 | Publicly accessible healthcare facility directory information and published first-aid protocols.           | Anonymous read allowed; standard disk encryption at rest; cached on public CDN edge.                     |
| **Tier 2** | **Internal Operational**   | Operational metadata, system settings, category taxonomies, and anonymized metrics.                        | Authenticated system access only; RBAC enforcement; standard disk encryption at rest.                    |
| **Tier 3** | **Restricted Identity**    | Staff credentials, responder licensing records, administrative audit logs, and organization memberships.   | Strict RBAC; MFA required; encrypted at rest (AES-256); hashed credentials; access logged immutably.     |
| **Tier 4** | **Confidential PHI & GPS** | Citizen live coordinates, health notes, emergency category selections, and responder real-time GPS tracks. | Extreme protection; encrypted at rest (AES-256); masked logs; **ephemeral retention (max 24h for GPS)**. |

---

## 2. Master Data Classification Matrix (32 Tables)

| Domain         | Table Name                      | Security Tier | Sensitive Columns                               | Encryption / Masking Policy                                                   | Statutory Retention Period (Jordan PDPL)                             |
| :------------- | :------------------------------ | :-----------: | :---------------------------------------------- | :---------------------------------------------------------------------------- | :------------------------------------------------------------------- |
| **Identity**   | `users`                         |  **Tier 3**   | `phone`, `email`, `password_hash`               | Password hashed with Argon2id; phone masked in logs (`+962 7 9*** **89`).     | Account lifetime + 30 days post-deletion.                            |
|                | `citizen_profiles`              |  **Tier 4**   | `known_allergies_encrypted`, `date_of_birth`    | Allergies encrypted via AES-256; date of birth stored as date only.           | Account lifetime (User can erase via Privacy Request).               |
|                | `responder_profiles`            |  **Tier 3**   | `national_id_hash`, `national_id_masked`        | Zero plaintext National ID; SHA-256 hash + masked display string.             | Professional licensing active period + 5 years.                      |
|                | `responder_credentials`         |  **Tier 3**   | `document_reference_hash`                       | Cryptographic reference hash; binary documents in encrypted private bucket.   | Active license validity + 5 years.                                   |
|                | `organizations`                 |  **Tier 2**   | `code`, `name_ar`                               | Standard disk encryption.                                                     | Permanent institutional record.                                      |
|                | `organization_members`          |  **Tier 3**   | `membership_role`                               | RBAC enforced; scoped by `organization_id`.                                   | Duration of employment/affiliation.                                  |
|                | `roles`                         |  **Tier 2**   | `name`                                          | Standard disk encryption.                                                     | Permanent system configuration.                                      |
|                | `permissions`                   |  **Tier 2**   | `action`, `resource`                            | Standard disk encryption.                                                     | Permanent system configuration.                                      |
|                | `user_roles`                    |  **Tier 3**   | `user_id`, `role_id`                            | RBAC mapping.                                                                 | Duration of assigned privileges.                                     |
| **Facilities** | `healthcare_facilities`         |  **Tier 1**   | None (Public directory)                         | Publicly accessible; cached openly.                                           | Permanent; refreshed daily.                                          |
|                | `facility_services`             |  **Tier 1**   | None (Public directory)                         | Publicly accessible.                                                          | Permanent; updated on facility re-licensing.                         |
|                | `facility_operating_hours`      |  **Tier 1**   | None (Public directory)                         | Publicly accessible.                                                          | Permanent; updated on schedule change.                               |
|                | `facility_contacts`             |  **Tier 1**   | None (Public emergency desks)                   | Publicly accessible.                                                          | Permanent; verified bi-annually.                                     |
|                | `facility_verification_records` |  **Tier 2**   | `verification_notes`                            | Restricted to medical supervisors.                                            | 7 years (Ministry of Health audit standard).                         |
| **Emergency**  | `incidents`                     |  **Tier 4**   | `category`, `severity_level`, `cdd_reference`   | Masked in standard logs; restricted to assigned responder & dispatcher.       | 3 years statutory audit retention; anonymized thereafter.            |
|                | `incident_locations`            |  **Tier 4**   | `latitude`, `longitude`, `geom`, `landmark_ar`  | Stored in PostGIS; coordinates restricted to active responders & dispatchers. | 30 days active retention; coordinates deleted, governorate retained. |
|                | `incident_assignments`          |  **Tier 3**   | `distance_meters_at_offer`                      | Proximity audit record.                                                       | 1 year.                                                              |
|                | `incident_status_history`       |  **Tier 3**   | `reason`                                        | Append-only immutable log.                                                    | 3 years.                                                             |
|                | `responder_locations`           |  **Tier 4**   | `latitude`, `longitude`, `geom`                 | PostGIS spatial point; **EPHEMERAL TELEMETRY**.                               | **24 hours maximum (Hard purge daemon enforced).**                   |
|                | `incident_notes`                |  **Tier 4**   | `content`                                       | Factual operational notes only; strictly non-diagnostic.                      | 3 years (Clinical handover audit trail).                             |
| **Content**    | `first_aid_categories`          |  **Tier 1**   | None                                            | Publicly accessible.                                                          | Permanent.                                                           |
|                | `first_aid_articles`            |  **Tier 1**   | None                                            | Publicly accessible; signed off by clinical reviewer.                         | Permanent.                                                           |
|                | `medical_reviewers`             |  **Tier 3**   | `syndicate_id`                                  | Restricted to clinical governance board.                                      | Professional appointment duration.                                   |
|                | `medical_reviews`               |  **Tier 2**   | `clinical_comments`                             | Audit record of clinical approval.                                            | 10 years (Regulatory medical sign-off trail).                        |
|                | `content_versions`              |  **Tier 1**   | `content_hash`                                  | Public content archive.                                                       | Permanent.                                                           |
| **Privacy**    | `consent_records`               |  **Tier 3**   | `ip_address_hash`, `user_agent`                 | IP address hashed via SHA-256.                                                | 5 years post-consent revocation (Jordan PDPL).                       |
|                | `privacy_requests`              |  **Tier 3**   | `fulfillment_notes`                             | Subject access and erasure requests.                                          | 5 years statutory compliance record.                                 |
|                | `data_retention_records`        |  **Tier 2**   | `records_purged_count`                          | System telemetry.                                                             | Permanent.                                                           |
| **System**     | `audit_logs`                    |  **Tier 3**   | `old_state`, `new_state`, `ip_address_hash`     | Append-only immutable table; masked PHI.                                      | 7 years (Statutory national security audit requirement).             |
|                | `device_sessions`               |  **Tier 3**   | `refresh_token_hash`, `device_fingerprint_hash` | SHA-256 hashed tokens; zero raw tokens.                                       | Session expiry (max 30 days) + 7 days grace.                         |
|                | `notifications`                 |  **Tier 3**   | `payload`, `body_ar`                            | High-priority emergency alerts.                                               | 90 days.                                                             |
|                | `system_settings`               |  **Tier 2**   | `value` (if encrypted)                          | Encrypted JSONB for sensitive settings.                                       | Permanent configuration.                                             |

---

## 3. Automated Data Retention & Purge Architecture

To guarantee that ephemeral GPS telemetry and expired privacy data are not retained indefinitely, an automated background worker executes the retention policy based on `data_retention_records`:

```sql
-- Automated Purge Routine for Ephemeral Responder GPS Tracks (Every 6 hours):
DELETE FROM responder_locations
WHERE recorded_at < NOW() - INTERVAL '24 hours';

-- Automated Location Generalization for Resolved Incidents older than 30 days:
-- Removes precise coordinates while preserving aggregate governorate statistics for MoH epidemiology:
DELETE FROM incident_locations
WHERE incident_id IN (
    SELECT id FROM incidents
    WHERE status IN ('RESOLVED', 'CANCELLED', 'FALSE_ALARM')
      AND resolved_at < NOW() - INTERVAL '30 days'
);
```
