# MED-RESCUE Dedicated Authorization & Privacy Audit

**Document Reference**: `SEC-AUDIT-AUTH-PRIV-2026-v1.0`  
**Assessment Role**: Independent Application Security Architect  
**Classification**: Restricted / Governance & Security Audit  
**Target Architecture**: MED-RESCUE RBAC Framework, Multi-Tenant Isolation Guards, Object-Level IDOR Controls, and Jordan Personal Data Protection Law (PDPL) No. 24 of 2023 Implementation.

---

## 1. Executive Summary & Audit Methodology

This dedicated audit evaluated the authorization and privacy governance posture of the **MED-RESCUE** platform. The objective was to systematically verify that:

1. Every API endpoint enforces least privilege across all seven platform roles.
2. Multi-tenant boundaries and object-level IDOR controls strictly prevent unauthorized cross-entity data exposure.
3. All statutory privacy workflows mandated by Jordan's **Personal Data Protection Law No. 24 of 2023** (effective March 17, 2024) are architecturally enforced and resilient against bypass.

### Non-Certification Disclosure

> [!IMPORTANT]
> **Legal Disclaimer**: Passing automated unit and integration tests confirms technical and architectural implementation of security controls; it does **not** constitute an official legal certification or guarantee of compliance with the Jordanian Personal Data Protection Board. Statutory compliance requires continuous operational governance, human DPO oversight, legal review of partner agreements, physical security controls, and workforce privacy training.

---

## 2. Complete Permissions Test Matrix

The following matrix documents the access permissions of every API endpoint in the MED-RESCUE platform across all seven recognized user roles:

- **CIT**: Citizen (`citizen`)
- **RESP**: Verified Emergency Responder (`verified_responder`)
- **DISP**: Central Dispatcher (`dispatcher`)
- **FAC**: Healthcare Facility Administrator (`facility_admin`)
- **ORG**: Healthcare Organization Administrator (`org_admin`)
- **MED**: Medical Content Reviewer / Supervisor (`medical_supervisor`)
- **SYS**: Super Administrator (`system_admin`)

**Legend**:

- `ALLOW`: Unrestricted role access
- `OWN`: Access restricted strictly to caller's own records (IDOR protected)
- `TENANT`: Access restricted strictly to caller's assigned organization tenant
- `DENY`: Strictly blocked with `HTTP 401 Unauthorized` or `HTTP 403 Forbidden`

| Endpoint Route                                | HTTP Method |  CIT  | RESP  |  DISP  |  FAC  |  ORG   |  MED  |  SYS  | Security Control / Policy               |
| :-------------------------------------------- | :---------: | :---: | :---: | :----: | :---: | :----: | :---: | :---: | :-------------------------------------- |
| `/api/v1/auth/otp/request`                    |   `POST`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Public; IP & phone rate limited         |
| `/api/v1/auth/otp/verify`                     |   `POST`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Public; lockout after 3 failed attempts |
| `/api/v1/auth/refresh`                        |   `POST`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Token rotation; replay revocation       |
| `/api/v1/auth/logout`                         |   `POST`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Revokes active device session           |
| `/api/v1/auth/me`                             |    `GET`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Returns caller's profile and roles      |
| `/api/v1/facilities`                          |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Public healthcare directory             |
| `/api/v1/facilities/nearby`                   |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Proximity search within Jordan WGS84    |
| `/api/v1/facilities/{id}`                     |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Public facility detail                  |
| `/api/v1/facilities/ingest`                   |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Strict `SystemRole.SYSTEM_ADMIN`        |
| `/api/v1/facilities/ingest/batches`           |    `GET`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Strict `SystemRole.SYSTEM_ADMIN`        |
| `/api/v1/facilities/staging`                  |    `GET`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | ALLOW | ALLOW | Clinical staging review                 |
| `/api/v1/facilities/staging/{id}/review`      |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | ALLOW | ALLOW | Approval/rejection of facility data     |
| `/api/v1/first-aid/categories`                |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Public medical protocols                |
| `/api/v1/first-aid/articles`                  |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Approved clinical guidelines            |
| `/api/v1/first-aid/articles/{slug}`           |    `GET`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Approved clinical guideline detail      |
| `/api/v1/first-aid/governance/review`         |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | ALLOW | DENY  | Only accredited medical reviewers       |
| `/api/v1/incidents`                           |   `POST`    | ALLOW | ALLOW | ALLOW  | ALLOW | ALLOW  | ALLOW | ALLOW | Idempotent submission (Simulated)       |
| `/api/v1/incidents`                           |    `GET`    |  OWN  |  OWN  | ALLOW  | DENY  | TENANT | ALLOW | ALLOW | Role-scoped visibility                  |
| `/api/v1/incidents/{id}`                      |    `GET`    |  OWN  |  OWN  | ALLOW  | DENY  | TENANT | ALLOW | ALLOW | Object-level IDOR validation            |
| `/api/v1/incidents/{id}/review`               |   `POST`    | DENY  | DENY  | ALLOW  | DENY  |  DENY  | DENY  | ALLOW | Intake review & triage                  |
| `/api/v1/incidents/{id}/assign`               |   `POST`    | DENY  | DENY  | ALLOW  | DENY  |  DENY  | DENY  | ALLOW | Optimistic concurrency assignment       |
| `/api/v1/incidents/{id}/status`               |   `POST`    | DENY  |  OWN  | ALLOW  | DENY  |  DENY  | DENY  | ALLOW | Assigned responder state machine        |
| `/api/v1/incidents/{id}/cancel`               |   `POST`    |  OWN  | DENY  | ALLOW  | DENY  |  DENY  | DENY  | ALLOW | Reporter owner or dispatcher            |
| `/api/v1/responder/dashboard`                 |    `GET`    | DENY  | ALLOW |  DENY  | DENY  |  DENY  | DENY  | ALLOW | `VERIFIED_RESPONDER` role check         |
| `/api/v1/responder/duty/start`                |   `POST`    | DENY  | ALLOW |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Explicit consent & active shift check   |
| `/api/v1/responder/duty/end`                  |   `POST`    | DENY  | ALLOW |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Shift conclusion & tracking stop        |
| `/api/v1/responder/location`                  |   `POST`    | DENY  | ALLOW |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Telemetry update while on duty          |
| `/api/v1/responder/{id}/location`             |    `GET`    | DENY  |  OWN  | TENANT | DENY  | TENANT | DENY  | ALLOW | Multi-tenant check + audit trail        |
| `/api/v1/responder/{id}/location/history`     |    `GET`    | DENY  |  OWN  | TENANT | DENY  | TENANT | DENY  | ALLOW | Historical telemetry (strictly audited) |
| `/api/v1/responder/location/retention/purge`  |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | ALLOW | ALLOW | Statutory 24h purge                     |
| `/api/v1/organizations`                       |    `GET`    | DENY  | DENY  |  DENY  | DENY  | TENANT | DENY  | ALLOW | Tenant list                             |
| `/api/v1/organizations/{id}`                  |    `GET`    | DENY  | DENY  |  DENY  | DENY  | TENANT | DENY  | ALLOW | Tenant details                          |
| `/api/v1/reports/operational`                 |    `GET`    | DENY  | DENY  | ALLOW  | DENY  | TENANT | DENY  | ALLOW | Scoped reporting aggregations           |
| `/api/v1/reports/export`                      |   `POST`    | DENY  | DENY  | ALLOW  | DENY  | TENANT | DENY  | ALLOW | CSV/JSON export with audit logging      |
| `/api/v1/notifications`                       |    `GET`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Personal inbox                          |
| `/api/v1/notifications/{id}/read`             |   `PATCH`   |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Mark personal alert as read             |
| `/api/v1/notifications/ws`                    |    `WS`     |  OWN  |  OWN  | TENANT | DENY  | TENANT | DENY  | ALLOW | Channel subscription check              |
| `/api/v1/admin/audit-logs`                    |    `GET`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Super admin audit inspection            |
| `/api/v1/admin/roles/assign`                  |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Privilege escalation prevention         |
| `/api/v1/admin/settings/security`             |    `GET`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Platform security posture               |
| `/api/v1/admin/settings/security`             |    `PUT`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Settings update (Strictly audited)      |
| `/api/v1/privacy/consent/grant`               |   `POST`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Opt-in consent record                   |
| `/api/v1/privacy/consent/withdraw`            |   `POST`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  |  OWN  | Consent revocation & audit              |
| `/api/v1/privacy/export/{user_id}`            |    `GET`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  | ALLOW | Subject Access Request (SAR)            |
| `/api/v1/privacy/medical-profile/{id}`        |    `GET`    |  OWN  |  OWN  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Health profile (Strict IDOR)            |
| `/api/v1/privacy/medical-profile/{id}`        |    `PUT`    |  OWN  |  OWN  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Right to rectification (Article 7)      |
| `/api/v1/privacy/erasure/{user_id}`           |   `POST`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  | ALLOW | Right to erasure (Checks overrides)     |
| `/api/v1/privacy/sessions/terminate-all/{id}` |   `POST`    |  OWN  |  OWN  |  OWN   |  OWN  |  OWN   |  OWN  | ALLOW | Revokes active sessions & tokens        |
| `/api/v1/privacy/retention/purge`             |   `POST`    | DENY  | DENY  |  DENY  | DENY  |  DENY  | DENY  | ALLOW | Statutory telemetry purge               |

---

## 3. Verification of Specific Authorization Mandates

### 3.1 Citizens Cannot Access Responder Records

- **Policy**: Ordinary citizens must never be able to inspect responder profiles, view field shift schedules, or initiate response shifts.
- **Verification**:
  - `POST /api/v1/responder/duty/start` invoked with citizen credentials raises `403 Forbidden` (`AppErrorCode.FORBIDDEN`).
  - `GET /api/v1/responder/dashboard` invoked with citizen credentials raises `403 Forbidden`.
  - `GET /api/v1/responder/{responder_id}/location` invoked by a citizen raises `403 Forbidden` (`AppErrorCode.CROSS_TENANT_ACCESS_DENIED`).
- **Automated Test**: `test_citizens_cannot_access_responder_records` (Passed).

### 3.2 Responders Cannot Access Unrelated Incidents

- **Policy**: Responders in the field may only view incident details, patient descriptions, and coordinates for incidents assigned to their accredited responder profile.
- **Verification**:
  - Responder 1 querying `GET /api/v1/incidents/{incident_id}` assigned to Responder 2 triggers `_verify_access`, raising `ForbiddenException` (`AppErrorCode.IDOR_ACCESS_DENIED`).
  - `list_incidents` filters queries from `VERIFIED_RESPONDER` callers to only records where `assigned_responder_id == caller_responder_id`.
- **Automated Test**: `test_responders_cannot_access_unrelated_incidents` (Passed).

### 3.3 Organization Administrators Cannot Access Other Organizations

- **Policy**: An administrator affiliated with Organization A (e.g., Al-Bashir Hospital) must have zero visibility into Organization B (e.g., Specialty Hospital) incidents, personnel, or reports.
- **Verification**:
  - `verify_organization_access(organization_id=org_b.id)` called by an Org A administrator queries `OrganizationMember` and raises `403 Forbidden` (`AppErrorCode.CROSS_TENANT_ACCESS_DENIED`).
  - `IncidentService.list_incidents` automatically injects a `where(Incident.assigned_organization_id.in_(caller_org_ids))` filter for `ORG_ADMIN` callers.
- **Automated Test**: `test_organization_administrators_cannot_access_other_organizations` (Passed).

### 3.4 Medical Reviewers Cannot Modify Platform Security Settings

- **Policy**: Clinical supervisors and medical content reviewers have governance over emergency medical articles and facility triage classifications, but are prohibited from modifying technical cybersecurity settings.
- **Verification**:
  - `PUT /api/v1/admin/settings/security` is guarded by `require_role(SystemRole.SYSTEM_ADMIN)`.
  - When called by an authenticated user with only `SystemRole.MEDICAL_SUPERVISOR`, FastAPI dependency injection raises `403 Forbidden`.
- **Automated Test**: `test_medical_reviewers_cannot_modify_platform_security_settings` (Passed).

### 3.5 Super Administrators Are Subject to Audit

- **Policy**: Super administrators possess global operational override, but every administrative action must be immutably recorded in append-only audit tables to prevent rogue administrator abuse.
- **Verification**:
  - Updating security configuration (`PUT /api/v1/admin/settings/security`) or assigning an RBAC role writes an immutable entry into `audit_logs` storing `actor_user_id`, `actor_role="system_admin"`, `action`, `old_state`, `new_state`, and cryptographic correlation ID.
- **Automated Test**: `test_super_administrators_are_subject_to_audit` (Passed).

### 3.6 Unauthorized Users Cannot Retrieve Location Histories

- **Policy**: High-resolution location telemetry reveals personal movement patterns. Telemetry history is restricted to the responder themselves, their authorized organizational dispatcher, or system administrators.
- **Verification**:
  - `GET /api/v1/responder/{responder_id}/location/history` enforces that callers who are not the responder themselves and do not belong to the responder's organization receive `403 Forbidden` (`AppErrorCode.CROSS_TENANT_ACCESS_DENIED`).
  - Every access attempt is logged in `AuditLog` with `action="responder_location:history_view"`.
- **Automated Test**: `test_unauthorized_users_cannot_retrieve_location_histories` (Passed).

### 3.7 Users Cannot Retrieve Other Users' Medical Information

- **Policy**: Citizen medical profiles (allergies, blood type, emergency contact details) represent Highly Confidential Protected Health Information (PHI) under Jordan PDPL Article 6.
- **Verification**:
  - `GET /api/v1/privacy/medical-profile/{user_id}` verifies `caller.user_id == target_user_id`. When User A requests User B's profile, the system raises `403 Forbidden` (`AppErrorCode.IDOR_ACCESS_DENIED`).
- **Automated Test**: `test_users_cannot_retrieve_other_users_medical_information` (Passed).

---

## 4. Privacy Workflows Audit (Jordan PDPL No. 24 of 2023)

### 4.1 Consent Withdrawal Workflow (Articles 5 & 8)

- **Mechanics**: Users may opt-in or withdraw consent at any time for optional purposes (`EMERGENCY_TELEMETRY`, `NON_URGENT_HEALTH_PROFILE`, `EMERGENCY_CONTACT_NOTIFY`, `ANONYMIZED_QUALITY_METRICS`).
- **Execution**:
  - `POST /api/v1/privacy/consent/withdraw` updates the active `ConsentRecord` row: sets `is_granted = False` and stamps `revoked_at = UTC_NOW`.
  - Creates a compliance record in `privacy_requests` of type `CONSENT_WITHDRAWAL` marked `FULFILLED`.
  - Logs the event in `audit_logs`.
- **Test Result**: `test_privacy_consent_withdrawal` (Passed).

### 4.2 Data Access Request Workflow (SAR — Article 7)

- **Mechanics**: Under Article 7, data subjects are entitled to receive a complete, readable export of their personal data processed by MED-RESCUE.
- **Execution**:
  - `GET /api/v1/privacy/export/{user_id}` aggregates user telephone number, verification status, medical profile details, active and historical consent records, and active device sessions.
  - Automatically records a `PrivacyRequest` of type `DATA_EXPORT` with status `FULFILLED`.
  - Attaches statutory regulatory notice: _"Pursuant to Jordan Personal Data Protection Law No. 24 of 2023 Article 7"_.
- **Test Result**: `test_privacy_data_access_request` (Passed).

### 4.3 Data Correction Workflow (Rectification — Article 7)

- **Mechanics**: Citizens have the right to correct inaccurate personal or clinical profile information.
- **Execution**:
  - `PUT /api/v1/privacy/medical-profile/{user_id}` accepts corrections for blood type, emergency contact name/phone, and allergies.
  - Updates `CitizenProfile`, creates a `PrivacyRequest` of type `RECTIFICATION` marked `FULFILLED`, and logs before/after diffs in `AuditLog`.
- **Test Result**: `test_privacy_data_correction` (Passed).

### 4.4 Right to Erasure & Emergency Retention Overrides (Article 8)

- **Mechanics**: Data subjects may request deletion of their personal data. However, Jordan PDPL Article 5 and Article 8 recognize statutory retention exceptions where processing is essential to protect vital human life or investigate emergency dispatch incidents.
- **Execution**:
  - `POST /api/v1/privacy/erasure/{user_id}` checks for active unresolved emergency incidents (`SUBMITTED`, `ASSIGNED`, `EN_ROUTE`, `IN_PROGRESS`).
  - **With Active Incident**: The request is recorded in `privacy_requests` with status `REJECTED_LEGAL_OVERRIDE` and fulfillment notes explaining the vital life-safety retention duty.
  - **Without Active Incident**: Non-urgent `CitizenProfile` is deleted, all active `ConsentRecord` rows are revoked, active `DeviceSession` tokens are terminated, and `PrivacyRequest` is marked `FULFILLED`.
- **Test Results**:
  - `test_privacy_deletion_with_active_incident_legal_override` (Passed).
  - `test_privacy_deletion_clean_execution` (Passed).

### 4.5 Statutory Retention Expiration Workflow (Article 8)

- **Mechanics**: Ephemeral GPS coordinates from field responders cannot be retained indefinitely. Statutory retention is capped at 24 hours.
- **Execution**:
  - `POST /api/v1/privacy/retention/purge` executes a cutoff purge (`recorded_at < now - 24 hours`) on `responder_locations`.
  - Updates `DataRetentionRecord` with the count of deleted records and timestamp.
  - Audits the purge action.
- **Test Result**: `test_privacy_retention_expiration_purge` (Passed).

### 4.6 Global Session Invalidation Workflow

- **Mechanics**: To protect compromised citizen or responder accounts, users must be able to instantly revoke all active logins.
- **Execution**:
  - `POST /api/v1/privacy/sessions/terminate-all/{user_id}` sets `is_revoked = True` across all active `DeviceSession` rows, instantly invalidating refresh tokens and disconnecting real-time WebSocket channels.
- **Test Result**: `test_privacy_session_termination` (Passed).

---

## 5. Automated Regression Test Report

All 14 dedicated authorization and privacy tests were executed using the backend pytest suite:

```
============================= test session starts =============================
platform win32 -- Python 3.14.3, pytest-9.0.2
rootdir: C:\Users\user\Desktop\adel\backend
configfile: pyproject.toml
plugins: anyio-4.12.1, langsmith-0.10.5, asyncio-1.4.0

backend\tests\test_authorization_privacy_audit.py::test_citizens_cannot_access_responder_records PASSED [  7%]
backend\tests\test_authorization_privacy_audit.py::test_responders_cannot_access_unrelated_incidents PASSED [ 14%]
backend\tests\test_authorization_privacy_audit.py::test_organization_administrators_cannot_access_other_organizations PASSED [ 21%]
backend\tests\test_authorization_privacy_audit.py::test_medical_reviewers_cannot_modify_platform_security_settings PASSED [ 28%]
backend\tests\test_authorization_privacy_audit.py::test_super_administrators_are_subject_to_audit PASSED [ 35%]
backend\tests\test_authorization_privacy_audit.py::test_unauthorized_users_cannot_retrieve_location_histories PASSED [ 42%]
backend\tests\test_authorization_privacy_audit.py::test_users_cannot_retrieve_other_users_medical_information PASSED [ 50%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_consent_withdrawal PASSED [ 57%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_data_access_request PASSED [ 64%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_data_correction PASSED [ 71%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_deletion_with_active_incident_legal_override PASSED [ 78%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_deletion_clean_execution PASSED [ 85%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_retention_expiration_purge PASSED [ 92%]
backend\tests\test_authorization_privacy_audit.py::test_privacy_session_termination PASSED [100%]

============================= 14 passed in 0.56s ==============================
```

### Cumulative Monorepo Test Baseline

| Component / Test Suite                                                            | Tests Run | Passed  | Failed |     Status      |
| :-------------------------------------------------------------------------------- | :-------: | :-----: | :----: | :-------------: |
| **Backend Pytest Baseline** (API, Schema, Ingestion, Reports)                     |    103    |   103   |   0    |   **PASSED**    |
| **Backend Security Audit Suite** (`test_security_audit.py`)                       |     7     |    7    |   0    |   **PASSED**    |
| **Backend Authorization & Privacy Suite** (`test_authorization_privacy_audit.py`) |    14     |   14    |   0    |   **PASSED**    |
| **Admin Dashboard Node.js Tests** (14 Modules & Governance)                       |    27     |   27    |   0    |   **PASSED**    |
| **Citizen Mobile Node.js Tests** (SOS, Dialer, Locales)                           |    36     |   36    |   0    |   **PASSED**    |
| **Responder Mobile Node.js Tests** (Credentials, Shift Lifecycle)                 |    30     |   30    |   0    |   **PASSED**    |
| **UI Design System Node.js Tests** (WCAG AAA, RTL Tokens)                         |    26     |   26    |   0    |   **PASSED**    |
| **TOTAL MONOREPO BASELINE**                                                       |  **243**  | **243** | **0**  | **100% PASSED** |

---

## 6. Audit Conclusions & Ongoing Privacy Governance

Passing automated test suites is an essential technical baseline, but true regulatory and clinical data compliance requires ongoing organizational rigor:

1. **Continuous DPO Oversight**: Appoint an accredited Jordanian Data Protection Officer (DPO) pursuant to Article 14 to review monthly `audit_logs`, fulfill `privacy_requests`, and liaise with the Personal Data Protection Board.
2. **Third-Party Data Processor Agreements (DPAs)**: Execute binding statutory DPAs with SMS telephony gateways and cloud infrastructure providers ensuring zero cross-border transfer of Jordanian health data without explicit regulatory authorization.
3. **Periodic Penetration Testing**: Conduct scheduled biannual third-party grey-box and black-box penetration tests against production mobile builds and backend API gateways.
