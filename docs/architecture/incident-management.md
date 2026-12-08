# MED-RESCUE Emergency Incident Management Engine

## 1. System Overview & Mission-Critical Architecture

The **MED-RESCUE Emergency Incident Management Engine** orchestrates the complete lifecycle of emergency assistance requests in Jordan. Designed with high reliability, idempotency, strict state validation, and role-based access control, the engine provides an explicit, audit-logged state machine for incident intake, clinical triage, assignment, operational response, and resolution.

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED: Citizen or Operator Intake
    SUBMITTED --> PENDING_REVIEW: Enqueued for Triage
    SUBMITTED --> UNDER_REVIEW: Dispatcher Begins Review
    PENDING_REVIEW --> UNDER_REVIEW: Dispatcher Begins Review
    UNDER_REVIEW --> APPROVED: Dispatcher Approves for Dispatch
    UNDER_REVIEW --> REJECTED: Triage Rejection (Hoax/Duplicate)
    SUBMITTED --> REJECTED: Direct Intake Rejection

    APPROVED --> ASSIGNED: Response Unit / Org Assigned
    ASSIGNED --> ACCEPTED: Responder Unit Accepts
    ASSIGNED --> APPROVED: Re-opened for Assignment
    ASSIGNED --> UNDER_REVIEW: Reverted to Review
    ASSIGNED --> REJECTED: Unit Decline / Rejection

    ACCEPTED --> EN_ROUTE: Responder Departs to Scene
    EN_ROUTE --> ARRIVED: Responder Arrives on Scene
    ARRIVED --> IN_PROGRESS: Emergency First Aid Initiated
    IN_PROGRESS --> COMPLETED: Patient Stabilized / Handed Over

    SUBMITTED --> CANCELLED: Cancelled with Audit Reason
    PENDING_REVIEW --> CANCELLED: Cancelled
    UNDER_REVIEW --> CANCELLED: Cancelled
    APPROVED --> CANCELLED: Cancelled
    ASSIGNED --> CANCELLED: Cancelled
    ACCEPTED --> CANCELLED: Cancelled
    EN_ROUTE --> CANCELLED: Cancelled
    ARRIVED --> CANCELLED: Cancelled
    IN_PROGRESS --> CANCELLED: Cancelled

    COMPLETED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

---

## 2. Safety Mandates & Simulated Environment Guardrails

> [!CAUTION]
> **Controlled Simulation Environment:**
>
> - The MVP operates strictly in a simulated environment (`is_simulated = True`).
> - **Never contact Jordan emergency services (Civil Defense 911).**
> - **Never dispatch real ambulances or emergency response vehicles.**
> - **Never represent a test incident as a real emergency to the public or authorities.**
> - Responders and response organizations dispatched in this engine are simulated training units.

### Origin Source Classification

The platform strictly classifies all incoming requests into 4 distinct categories:

| Source Code                      | Classification                 | Operational Meaning                                                  |
| -------------------------------- | ------------------------------ | -------------------------------------------------------------------- |
| `EMERGENCY_PHONE_CALL`           | Emergency Phone Call Reference | Direct telephone hotline / Civil Defense 911 reference ticket        |
| `IN_APP_INCIDENT_RECORD`         | In-App Incident Record         | Citizen mobile application digital emergency report                  |
| `AUTHORIZED_SERVICE_REQUEST`     | Authorized Service Request     | Inter-hospital, clinical transfer, or partner facility service order |
| `CONFIRMED_OPERATIONAL_DISPATCH` | Confirmed Operational Dispatch | Authorized simulated dispatch unit under active monitoring           |

---

## 3. Incident Data Model

Every incident in MED-RESCUE tracks complete clinical, geographical, operational, and audit information:

```mermaid
classDiagram
    class Incident {
        +UUID id
        +String idempotency_key
        +UUID reporter_id
        +UUID citizen_user_id
        +String status
        +String category
        +String description
        +String severity_level
        +String governorate
        +String source
        +UUID assigned_organization_id
        +UUID assigned_responder_id
        +UUID destination_facility_id
        +String cdd_reference_number
        +DateTime resolved_at
        +String cancellation_reason
        +UUID cancelled_by_user_id
        +DateTime cancelled_at
        +Int version
        +Boolean is_simulated
        +DateTime created_at
        +DateTime updated_at
    }
    class IncidentLocation {
        +UUID id
        +UUID incident_id
        +Decimal latitude
        +Decimal longitude
        +Geometry geom
        +Decimal accuracy_meters
        +String landmark_ar
    }
    class IncidentStatusHistory {
        +UUID id
        +UUID incident_id
        +String from_status
        +String to_status
        +UUID changed_by_user_id
        +String reason
        +DateTime created_at
    }
    class IncidentAssignment {
        +UUID id
        +UUID incident_id
        +UUID responder_profile_id
        +String assignment_status
        +DateTime offered_at
        +DateTime responded_at
        +Int distance_meters_at_offer
    }
    Incident *-- IncidentLocation
    Incident *-- IncidentStatusHistory
    Incident *-- IncidentAssignment
```

---

## 4. The 12 Incident Statuses & State Transition Rules

The state transition engine enforces explicit allowable transitions:

| State            | Allowed Next States                                                   | Responsible Role        | Purpose                                    |
| ---------------- | --------------------------------------------------------------------- | ----------------------- | ------------------------------------------ |
| `SUBMITTED`      | `PENDING_REVIEW`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `CANCELLED` | Citizen / Dispatcher    | Initial citizen report intake              |
| `PENDING_REVIEW` | `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `CANCELLED`                   | Dispatcher              | Enqueued in dispatch triage board          |
| `UNDER_REVIEW`   | `APPROVED`, `REJECTED`, `CANCELLED`                                   | Dispatcher / Supervisor | Active triage and severity assessment      |
| `APPROVED`       | `ASSIGNED`, `CANCELLED`                                               | Dispatcher / Org Admin  | Validated emergency ready for dispatch     |
| `ASSIGNED`       | `ACCEPTED`, `APPROVED`, `UNDER_REVIEW`, `REJECTED`, `CANCELLED`       | Dispatcher / Responder  | Unit assigned to response mission          |
| `ACCEPTED`       | `EN_ROUTE`, `CANCELLED`                                               | Responder               | Response unit confirms dispatch acceptance |
| `EN_ROUTE`       | `ARRIVED`, `CANCELLED`                                                | Responder               | Unit traveling to incident coordinates     |
| `ARRIVED`        | `IN_PROGRESS`, `CANCELLED`                                            | Responder               | Unit physically on scene                   |
| `IN_PROGRESS`    | `COMPLETED`, `CANCELLED`                                              | Responder               | First aid / life support underway          |
| `COMPLETED`      | _None (Terminal)_                                                     | Responder / Dispatcher  | Emergency resolved, handover complete      |
| `REJECTED`       | _None (Terminal)_                                                     | Dispatcher              | Hoax, duplicate, or unverified request     |
| `CANCELLED`      | _None (Terminal)_                                                     | Reporter / Dispatcher   | Incident aborted with audit reason         |

---

## 5. Idempotency & Duplicate Prevention Engine

### 5.1 Idempotency Key Replay Protection

- Clients supply an idempotency key via the `X-Idempotency-Key` header or payload `idempotency_key`.
- If an incident with the specified key already exists, the engine safely replays the existing incident response (`200 OK` with `X-Idempotent-Replay: true`), preventing duplicate records and duplicate dispatches.

### 5.2 Proximity-Based Duplicate Detection

- Protects against panic multi-submissions from citizens:
  - If the same reporter submits an incident with the identical `category` within **120 seconds** and within **50 meters** of an active incident, the submission is rejected with `409 Conflict` (`DUPLICATE_INCIDENT_DETECTED`).

---

## 6. Concurrency Control & Assignment Collisions

Emergency dispatch centers feature multiple operators acting concurrently. MED-RESCUE implements **Optimistic Concurrency Control (OCC)**:

- Each incident maintains an integer `version` field incremented on every mutation.
- When assigning an incident (`POST /api/v1/incidents/{incident_id}/assign`), operators submit an `expected_version`.
- If another operator assigned or modified the incident concurrently, the version check fails immediately with `409 Conflict: Concurrent assignment collision`, preventing race conditions and double-dispatch.

---

## 7. Role-Based Access Control (RBAC) & IDOR Security

| Actor            | Submit | View              | Review & Approve | Assign    | Update Operational Status               | Cancel               |
| ---------------- | ------ | ----------------- | ---------------- | --------- | --------------------------------------- | -------------------- |
| **Citizen**      | Yes    | Own reported only | No               | No        | No                                      | Own reported only    |
| **Responder**    | No     | Assigned only     | No               | No        | Assigned (`ACCEPTED` $\to$ `COMPLETED`) | If unable to respond |
| **Dispatcher**   | Yes    | Global access     | Yes              | Yes       | Global override                         | Yes                  |
| **Org Admin**    | Yes    | Org-scoped        | Yes              | Org units | Org-scoped                              | Yes                  |
| **System Admin** | Yes    | Global access     | Yes              | Yes       | Global override                         | Yes                  |

---

## 8. API Endpoints

- `POST /api/v1/incidents` — Submit a new emergency incident.
- `GET /api/v1/incidents/{incident_id}` — Retrieve full incident details (IDOR-protected).
- `GET /api/v1/incidents` — List incidents scoped to caller's role with status/governorate filters.
- `POST /api/v1/incidents/{incident_id}/review` — Dispatcher triage review (`START_REVIEW`, `APPROVE`, `REJECT`).
- `POST /api/v1/incidents/{incident_id}/assign` — Unit assignment with version concurrency guard.
- `POST /api/v1/incidents/{incident_id}/status` — Operational status transition engine.
- `POST /api/v1/incidents/{incident_id}/cancel` — Cancellation with mandatory audit justification.

---

## 9. Automated Test Coverage

The engine is verified by 10 integration test cases in `backend/tests/test_incident_management.py`:

- [x] Geographic coordinate validation within Jordan boundaries (29.18°N to 33.40°N, 34.90°E to 39.35°E).
- [x] Idempotency key replay returning identical response without side effects.
- [x] Proximity duplicate detection within 120s / 50m.
- [x] Complete valid state transition lifecycle (`SUBMITTED` $\to$ `COMPLETED`).
- [x] Invalid state transition rejection (preventing illegal phase jumps and resurrection of terminal states).
- [x] Clinical rejection workflow (`SUBMITTED` $\to$ `REJECTED`).
- [x] Optimistic concurrency control detecting conflicting assignment collisions.
- [x] Incident cancellation across active states and prohibition on terminal states.
- [x] Insecure Direct Object Reference (IDOR) access control for citizens and responders.
- [x] Controlled simulation safeguard flags and source classification.
