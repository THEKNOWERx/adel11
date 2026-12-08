# MED-RESCUE: Actors, Permissions & Behavioral Specifications

This document defines the 7 authorized actor archetypes within MED-RESCUE, detailing their permissions, operational capabilities, strict boundaries, workflows, failure modes, and audit logging requirements.

---

## 1. Actor Archetype Summary

| Actor                           | Category             | Target Interface                                       | Verification Level                                                              |
| :------------------------------ | :------------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------ |
| **1. Citizen / Resident**       | Public User          | Citizen Mobile App (`apps/citizen-mobile`)             | Unauthenticated Guest or SMS OTP Verified.                                      |
| **2. Verified Responder**       | Accredited Volunteer | Responder Mobile App (`apps/responder-mobile`)         | High: Medical Syndicate ID + National ID + Manual Clinical Vetting.             |
| **3. Dispatcher**               | Internal Operations  | Internal Operations Dashboard (`apps/admin-dashboard`) | High: Internal Staff + Role-Based Access Control (RBAC) + MFA.                  |
| **4. Facility Administrator**   | Healthcare Partner   | Operations Portal / Facility Management                | Verified Hospital / Pharmacy Representative + Official Authorization.           |
| **5. Medical Content Reviewer** | Clinical Governance  | Operations Portal / Clinical Content Suite             | Medical Director / Emergency Physician certified by Jordan Medical Association. |
| **6. System Administrator**     | Engineering & DevOps | Cloud Infrastructure & Operations Portal               | Privileged Operator + FIDO2 Hardware Key + Dedicated Admin VPC.                 |
| **7. Super Administrator**      | Executive Governance | Identity Governance & Compliance Console               | Ultimate Authority (dual-control approval required for root actions).           |

---

## 2. Detailed Actor Specifications

---

### Actor 1: Citizen / Resident (المواطن والمقيم)

#### A. Role Summary & Context

Any individual physically located within the Hashemite Kingdom of Jordan requiring urgent healthcare navigation, 24/7 pharmacy lookup, protocolized first-aid guidance, or requesting bystander medical assistance. Often operating under extreme acute psychological stress, in low-bandwidth environments, or with trembling hands.

#### B. Permissions

- `READ:PUBLIC_FACILITIES`: Query nearby hospitals, clinics, and on-call pharmacies.
- `READ:FIRST_AID_GUIDES`: Access MoH-approved emergency guides (online and offline).
- `CREATE:INCIDENT_REQUEST`: Submit an assistance request within Jordan borders.
- `READ:OWN_INCIDENT_SESSION`: Stream updates for an active incident initiated by that device.
- `CANCEL:OWN_INCIDENT`: Cancel an active request before responder arrival.

#### C. Allowed Actions

1. Execute instantaneous, single-tap direct phone calls to Jordan's National Emergency Number (**911**).
2. Browse verified emergency hospitals, comprehensive health centers, and 24/7 pharmacies ranked by proximity.
3. Access step-by-step first-aid protocols (CPR, choking, severe bleeding, burns, poisoning) with clear visual diagrams in Arabic.
4. Submit an assistance request with GPS coordinates and high-level emergency category (e.g., trauma, respiratory, cardiac).
5. Share a live incident tracking link with immediate emergency contacts.

#### D. Forbidden Actions

1. **CANNOT dispatch an official ambulance directly** (Civil Defense ambulances are exclusively dispatched by official 911 dispatchers).
2. Cannot view the personal identity, personal phone number, or live location of responders outside an active assigned incident.
3. Cannot query incidents created by other citizens.
4. Cannot access or modify facility operational records, bed counts, or pharmacy schedules.
5. Cannot submit incidents with coordinates located outside the borders of Jordan.

#### E. Primary Workflow: Acute Emergency Assistance Request

```
[ Citizen opens app ]
      │
      ├──> Instant 911 Dial Banner is persistently visible at top
      │
      ▼
[ Tap "طلب مساعدة طبية عاجلة" (Request Medical Assistance) ]
      │
      ├── (1) Automated GPS capture & Jordan bounds validation (29.18–33.38 N, 34.95–39.30 E)
      ├── (2) Select emergency category (Icons + Arabic labels)
      ├── (3) Instant submission (Idempotency-Key generated on device)
      │
      ▼
[ Incident Created: SUBMITTED ]
      │
      ├── Screen displays: "جاري البحث عن مسعف قريب..." (Searching for nearby responder...)
      ├── Reassurance prompt: "في الحالات المهددة للحياة، اتصل فوراً بالدفاع المدني 911"
      ├── Live map displays victim location and nearby facility options
      │
      ▼
[ Responder Accepts Alert ]
      │
      ├── UI updates to: "المسعف في الطريق إليك" (Responder en route)
      ├── Displays responder first name, qualification badge, and live ETA
      │
      ▼
[ On-Scene Arrival & Handover ]
      ├── Responder confirms physical presence
      └── Citizen confirms arrival / incident concludes
```

#### F. Failure Scenarios & Mitigations

- **Failure 1: Complete Loss of Cellular Data / Offline**:
  - _Behavior_: App automatically detects offline state, transitions to offline mode, and displays cached emergency facility phone numbers and vector map. Emphasizes prominent single-tap 911 dialer.
- **Failure 2: GPS Inaccurate or Disabled**:
  - _Behavior_: Prompts user with high-contrast Arabic governorate/area selector (e.g. Amman - Khalda) while requesting one-time location permission.
- **Failure 3: No Nearby Responders Available**:
  - _Behavior_: If no volunteer accepts within 90 seconds, UI prominently displays: _"لم يتم العثور على مسعف متطوع قريب. يرجى الاتصال بالدفاع المدني (911) فوراً"_ with a direct call trigger.

#### G. Audit Requirements

- Timestamp of incident submission, emergency category, and device hash.
- Strict Jordan PDPL Compliance: GPS coordinates must be purged from memory upon incident resolution. Zero unencrypted location breadcrumbs persisted.

---

### Actor 2: Verified Responder (المسعف المعتمد)

#### A. Role Summary & Context

Certified healthcare professionals, licensed emergency medical technicians (EMTs), physicians, nurses, or accredited Red Crescent first-aid volunteers authorized to provide critical pre-hospital life support prior to official ambulance arrival.

#### B. Permissions

- `AUTH:RESPONDER_LOGIN`: Access the dedicated responder portal.
- `UPDATE:DUTY_STATUS`: Toggle availability (`AVAILABLE`, `BUSY`, `OFF_DUTY`).
- `RECEIVE:PROXIMITY_ALERTS`: Receive push/WebSocket notifications for nearby emergencies.
- `ACCEPT_REJECT:INCIDENT`: Accept or decline proximity assistance requests.
- `STREAM:LOCATION_TELEMETRY`: Broadcast live transit coordinates while responding.
- `UPDATE:INCIDENT_STATUS`: Transition incident to `EN_ROUTE`, `ON_SCENE`, `HANDOVER_TO_CDD`.

#### C. Allowed Actions

1. Set duty radius (e.g. 3 km, 5 km, 10 km) and duty status.
2. Review incoming emergency notifications showing distance, emergency category, and victim age group (no patient PII).
3. Accept an incident and access turn-by-turn navigation to the victim's location.
4. Report status: "En Route" (في الطريق), "Arrived on Scene" (وصلت للموقع), "Handed over to 911" (تم التسليم للدفاع المدني).
5. Record non-diagnostic factual first-aid intervention notes (e.g. "Applied tourniquet to right thigh", "Initiated CPR").

#### D. Forbidden Actions

1. Cannot access incidents outside designated response radius or assigned governorate.
2. Cannot view citizen medical history or permanent citizen profile data.
3. Cannot issue prescriptions, suggest controlled medications, or declare formal death on-scene.
4. Cannot view other responders' coordinates unless collaborating on a multi-casualty incident.
5. Cannot modify their own accreditation status or alter audit records.

#### E. Primary Workflow: Emergency Proximity Alert Response

```
[ Responder is "On Duty - Available" ]
      │
      ▼
[ High-Priority Proximity Alert Received (VoIP/Sound bypass) ]
      │
      ├── Notification details: Category (e.g. اختناق / Choking), Distance (800m), ETA (3 mins)
      │
      ├── Action A: Reject / Dismiss (Incident offered to next closest responder)
      │
      └── Action B: Accept ("قبول النداء")
            │
            ▼
      [ Incident Transitions to RESPONDER_ASSIGNED ]
            │
            ├── System provides turn-by-turn road navigation to victim coordinates
            ├── Continuous location telemetry streamed to Redis (10s intervals)
            │
            ▼
      [ Tap "وصلت إلى الموقع" (Arrived on Scene) ]
            │
            ├── Incident Transitions to ON_SCENE
            ├── Citizen app displays confirmation that responder has arrived
            │
            ▼
      [ Official CDD Ambulance 911 Arrives ]
            │
            ├── Responder performs verbal clinical handover to CDD paramedic crew
            ├── Tap "تسليم لطواقم الدفاع المدني" (Handover to Civil Defense)
            ├── Input handover notes (Ambulance vehicle ID / crew name)
            └── Incident Transitions to RESOLVED; Responder returns to AVAILABLE
```

#### F. Failure Scenarios & Mitigations

- **Failure 1: Responder Loses Connectivity During Transit**:
  - _Behavior_: App preserves cached victim destination on local map. Telemetry buffer queues coordinate pings and flushes upon reconnection.
- **Failure 2: Responder Encounters Road Hazard or Cannot Reach Victim**:
  - _Behavior_: Responder taps "إلغاء الاستجابة لظرف طارئ" (Abort Response). System instantly re-opens incident to other candidates and notifies the central dispatcher.

#### G. Audit Requirements

- All status transitions (`ACCEPT`, `EN_ROUTE`, `ON_SCENE`, `HANDOVER`) cryptographically logged with GPS timestamps.
- License expiration dates and accreditation review logs maintained immutably.

---

### Actor 3: Dispatcher (مشرف العمليات المركزية)

#### A. Role Summary & Context

Trained operations staff and emergency medical dispatchers operating in the central operations room. Monitors real-time incident queues across Jordan's 12 governorates, validates anomalies, and coordinates manual telephone escalation with Jordan Civil Defense (911).

#### B. Permissions

- `READ:ALL_ACTIVE_INCIDENTS`: View live incident dashboard and regional heatmaps.
- `VERIFY:INCIDENT`: Validate legitimacy of assistance requests.
- `MANUAL_ESCALATE:CDD_911`: Escalate incident to Civil Defense via official protocol or telephony.
- `REASSIGN:RESPONDER`: Reassign or dispatch secondary responders to severe incidents.
- `CLOSE:INCIDENT_FALSE_ALARM`: Terminate abusive or accidental requests.

#### C. Allowed Actions

1. Monitor all active incidents across governorates with real-time GIS map layers.
2. View response times, responder assignment status, and pending unassigned queues.
3. Trigger manual emergency telephone escalation to Civil Defense Directorate (CDD / 911) with one-click coordinate copying.
4. Flag and terminate fraudulent or accidental incident submissions with reason codes.
5. Broadcast regional safety advisories (e.g. flash flood warnings in Petra/Wadi Mujib, winter blizzards in Ajloun/Shobak).

#### D. Forbidden Actions

1. Cannot edit medical content or approve triage protocols without clinical reviewer sign-off.
2. Cannot modify database schemas, delete audit logs, or alter system configurations.
3. Cannot bypass multi-factor authentication or share operational sessions.

#### E. Primary Workflow: Incident Queue Monitoring & Escalation

```
[ Dispatcher monitors Central Operations Console ]
      │
      ▼
[ Alert: Incident INC-901 Unassigned for > 90 seconds ]
      │
      ├── Category: Severe Trauma / Traffic Collision on Desert Highway (Karak Governorate)
      ├── Status: SEARCHING_RESPONDERS (Zero volunteers within 10km radius)
      │
      ▼
[ Dispatcher Initiates Protocolized Escalation ]
      │
      ├── (1) Reviews victim coordinates (EPSG:4326) and closest landmark
      ├── (2) Clicks "تصعيد لعمليات الدفاع المدني 911" (Escalate to CDD 911)
      ├── (3) Executes direct telephone communication with regional CDD operations center
      ├── (4) Records CDD dispatch case reference number in incident record
      │
      ▼
[ Incident Transitions to ESCALATED_TO_CDD ]
      └── Citizen app updates with reassurance message and official CDD dispatch notice
```

#### F. Audit Requirements

- Full audit recording of every manual status override, cancellation, or CDD escalation note.
- Operator ID stamped on all reviewed incident records.

---

### Actor 4: Facility Administrator (مدير المنشأة الطبية)

#### A. Role Summary & Context

Designated administrative or operational representative of an accredited hospital, emergency medical center, or 24/7 on-call community pharmacy in Jordan.

#### B. Permissions

- `READ:OWN_FACILITY`: View facility directory record and historical verification status.
- `UPDATE:FACILITY_STATUS`: Update emergency department intake capacity and operating status.
- `UPDATE:ON_CALL_SHIFTS`: Manage rotating pharmacy on-call rosters and night-shift hours.
- `UPDATE:EMERGENCY_CONTACTS`: Maintain verified direct emergency intake desk phone lines.

#### C. Allowed Actions

1. Toggle emergency department operational availability:
   - "Ready for Intake" (جاهز لاستقبال الحالات)
   - "Critical Divert / Full Capacity" (ضغط شديد / تحويل الحالات الحرجة)
2. Update primary emergency phone numbers and trauma center accreditation details.
3. Validate and publish daily on-call pharmacy schedules accredited by the Jordan Pharmacists Association.

#### D. Forbidden Actions

1. **CANNOT view patient medical records or citizen incident details.**
2. Cannot access responder telemetry or dispatch queues.
3. Cannot modify facility physical coordinates or governorate classification without System Admin approval.

---

### Actor 5: Medical Content Reviewer (المراجع الطبي المعتمد)

#### A. Role Summary & Context

Senior emergency physician or clinical safety director registered with the Jordan Medical Association and Ministry of Health. Responsible for clinical governance, protocol integrity, and verifying all user-facing triage and first-aid content.

#### B. Permissions

- `READ:CLINICAL_CONTENT`: Review all medical content, algorithms, and first-aid guides.
- `DRAFT:CLINICAL_CONTENT`: Propose revisions to first-aid steps or triage criteria.
- `APPROVE:CLINICAL_CONTENT`: Formally approve and sign off on medical publication bundles.
- `REJECT:CLINICAL_CONTENT`: Block unverified or clinically dangerous guidance.

#### C. Allowed Actions

1. Review first-aid guidance in both Arabic and English to guarantee clinical safety and linguistic clarity.
2. Sign off on clinical updates using digital verification signatures.
3. Enforce strict non-diagnostic language (preventing algorithmic claims or drug recommendations).
4. Verify alignment with Jordan Ministry of Health and Red Crescent standards.

#### D. Forbidden Actions

1. Cannot publish clinical guidance directly to production without dual-reviewer approval.
2. Cannot introduce algorithmic diagnosis features or drug dosage calculators.
3. Cannot access operational dispatch consoles or operational infrastructure.

---

### Actor 6: System Administrator (مدير النظام التقني)

#### A. Role Summary & Context

Senior DevOps and platform reliability engineers responsible for cloud infrastructure, database integrity, integration adapters, and performance monitoring.

#### B. Permissions

- `MANAGE:INFRASTRUCTURE`: Monitor server metrics, database replication, and Redis cache clusters.
- `MANAGE:INTEGRATIONS`: Configure third-party boundary adapters (Mapbox, FCM, SMS gateways).
- `MANAGE:CONFIG`: Manage application feature flags and rate-limiting rules.
- `READ:SYSTEM_TELEMETRY`: Access anonymized system performance logs.

#### C. Allowed Actions

1. Rotate API credentials, SSL/TLS certificates, and JWT cryptographic keys.
2. Monitor system health, PostGIS spatial query latencies, and WebSocket connection pools.
3. Configure integration modes (switching adapters between mock, sandbox, and certified live).
4. Trigger automated database backups and execute disaster recovery drills.

#### D. Forbidden Actions

1. Cannot read unencrypted personal health records or citizen location trails.
2. Cannot bypass immutable audit log controls or wipe audit tables.
3. Cannot independently grant super-administrator privileges.

---

### Actor 7: Super Administrator (المشرف العام)

#### A. Role Summary & Context

Executive oversight authority (Ministry of Health / Platform Steering Committee). Holds ultimate governance authority over identity, role assignments, system-wide kill-switches, and regulatory compliance.

#### B. Permissions

- `MANAGE:ROLES_PERMISSIONS`: Assign or revoke privileged roles (Dispatchers, Content Reviewers, Admins).
- `EXECUTE:EMERGENCY_KILLSWITCH`: Activate platform emergency freeze or external dispatch cutoff.
- `AUDIT:FULL_COMPLIANCE`: Access immutable compliance audit reports for Jordan PDPL authorities.

#### C. Allowed Actions

1. Authorize privileged staff onboarding and offboarding.
2. Engage the Emergency Integration Kill-Switch to sever digital connections if external systems behave erratically.
3. Generate statutory compliance audit exports for regulatory bodies.

#### D. Forbidden Actions

1. Single-handed execution of root destructive operations (requires dual-custody approval).
2. Direct tampering with database tables without migration audit trails.
