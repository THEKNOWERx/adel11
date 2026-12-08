# MED-RESCUE Controlled Pilot Program Plan: Jordan

**Document ID**: `MED-PILOT-PLN-001`  
**Version**: 1.0.0 (Production Pilot Ready)  
**Classification**: Controlled Operational Document  
**Target Jurisdiction**: Hashemite Kingdom of Jordan  
**Governing Authorities**: Ministry of Health (MoH), Civil Defense Directorate (CDD / 911), Ministry of Digital Economy and Entrepreneurship (MoDEE)

---

## 1. Executive Summary & Program Objectives

The MED-RESCUE Controlled Pilot is a phased, field-tested validation program designed to evaluate the platform with real citizens, healthcare facilities, and volunteer emergency responders in Jordan while enforcing strict clinical, technical, and operational safety guardrails.

### Core Objectives:

1. **Clinical & Life-Safety Verification**: Validate that the platform strictly complements—and never hinders, delays, or replaces—the national emergency services of the **Civil Defense Directorate (CDD / 911)**.
2. **Directory & First-Aid Efficacy**: Test citizen usability and information accuracy for verified healthcare facilities, specialized trauma/burn capabilities, and Ministry of Health-certified first-aid protocols.
3. **Controlled Workflow Stress-Testing**: Validate responder assignment, status transitions, and geospatial proximity workflows under strictly isolated, synthetic test conditions without impacting live emergency services.
4. **Jordan Regulatory Compliance**: Enforce compliance with the Jordan Personal Data Protection Law (PDPL) No. 24 of 2023, MoH digital health guidelines, and national medical ethics charters.

---

## 2. Pilot Geography & Geospatial Boundaries

To balance high-density urban emergency infrastructure with diverse healthcare facility distributions, the pilot is restricted to two designated geographic zones.

```
+-----------------------------------------------------------------------------------+
|                           JORDAN PILOT GEOGRAPHY                                  |
+-----------------------------------------------------------------------------------+
|  ZONE 1: GREATER AMMAN (Urban Capital Core)                                      |
|  - Sub-districts: Abdali, Zahran, Jubeiha, Tla' Al-Ali, Medina                      |
|  - Bounding Box: [31.9200° N, 35.8400° E] to [32.0300° N, 35.9600° E]             |
|  - Characteristics: High tertiary hospital density, complex traffic corridors,    |
|    dual public/private healthcare hubs, diverse citizen demographics.             |
+-----------------------------------------------------------------------------------+
|  ZONE 2: IRBID METROPOLITAN & UNIVERSITY DISTRICT (Urban/Regional Hub)            |
|  - Sub-districts: Qasabah Irbid, University District, King Abdullah Hospital Hub  |
|  - Bounding Box: [32.4800° N, 35.8200° E] to [32.5800° N, 35.9200° E]             |
|  - Characteristics: Major regional teaching hospitals, high student/volunteer    |
|    density, peripheral rural-access interface.                                    |
+-----------------------------------------------------------------------------------+
```

### Geospatial Enclosure Guardrails:

- **Server-side PostGIS Geo-fencing**: Coordinates submitted outside these bounding polygons are automatically flagged as out-of-bounds, preventing simulated exercises outside authorized supervisor radius.
- **Prohibited Areas**: Active military installations, border operational zones, and high-security government compounds are explicitly masked from geospatial mapping.

---

## 3. Participating Organizations & Stakeholder Matrix

```mermaid
flowchart TD
    MOH["Ministry of Health (MoH Jordan)
    Regulatory Oversight & Clinical Sign-off"] --> PMO["MED-RESCUE Pilot Management Office"]
    CDD["Civil Defense Directorate (CDD / 911)
    Emergency Liaison & Safety Advisory"] --> PMO
    MODEE["MoDEE Data Protection Unit
    PDPL 2023 Regulatory Oversight"] --> PMO

    PMO --> FACOPS["Participating Healthcare Facilities"]
    PMO --> RESPCORPS["Vetted Volunteer Responder Corps"]
    PMO --> CITGRP["Enrolled Citizen Pilot Cohort"]

    FACOPS --> HOSP["Public, Military & Private Hospitals"]
    FACOPS --> PHARM["Jordanian Pharmacists Association (JPA)"]
    RESPCORPS --> JRCS["Jordan Red Crescent Society (JRCS)"]
    RESPCORPS --> UNIV["Jordan University & JUST First-Aid Clubs"]
```

### Institutional Roles & Responsibilities:

| Organization                                                                                        | Key Role in Pilot                                | Key Deliverables & Oversight                                                       | Authorized Signatory                             |
| :-------------------------------------------------------------------------------------------------- | :----------------------------------------------- | :--------------------------------------------------------------------------------- | :----------------------------------------------- |
| **Ministry of Health (MoH)**                                                                        | Primary Sovereign Sponsor & Regulatory Authority | Clinical protocol certification, facility registry verification, ethics sign-off.  | Director of Licensing & Disaster Preparedness    |
| **Civil Defense Directorate (CDD / 911)**                                                           | National Emergency Liaison                       | Review of escalation pathways, zero-dispatch interference audit, liaison channel.  | Director of Communications & Joint Operations    |
| **MoDEE Data Protection Unit**                                                                      | Data Protection Supervisory Authority            | Review of Privacy Notice, consent mechanisms, and cross-border transfer freeze.    | Data Protection Commissioner / Legal Director    |
| **Jordan Red Crescent Society (JRCS)**                                                              | Certified Volunteer Responder Provider           | Provision of certified community first-responders, field drill coordination.       | Secretary General / Head of First Aid Operations |
| **Participating Hospitals** (Al-Bashir, Prince Hamzah, KAUH, Jordan Univ. Hosp, Specialty Hospital) | Facility Information & Capability Verification   | Real-time verification of ER contacts, specialty services, bed/trauma capability.  | Hospital Director / Chief Medical Officer        |
| **Jordan Pharmacists Association (JPA)**                                                            | Pharmacy Data Verification                       | Verification of night/weekend on-call (_Munawib_) pharmacy records in pilot zones. | JPA Representative                               |

---

## 4. Formal Partnership Approvals & Governance Framework

No pilot activity may commence without the following documented legal and operational authorizations executed in writing:

1. **Inter-Agency Memorandum of Understanding (MoU - Ref: `MED-MOU-2026-JO`)**:
   - Tripartite agreement between MED-RESCUE Program, MoH, and JRCS detailing data ownership, non-diagnostic boundaries, and volunteer insurance coverage.
2. **CDD Operational Non-Interference Certificate (`CDD-CERT-SAF-0911`)**:
   - Formal validation certifying that MED-RESCUE in Pilot Modes A and B is completely isolated from the National 911 Computer-Aided Dispatch (CAD) system.
3. **MoDEE Personal Data Protection Filing (`PDPL-NOTIF-2026-044`)**:
   - Formal compliance notification submitted to the Personal Data Protection Unit under Article 12 of Jordan PDPL No. 24 of 2023.
4. **Clinical Safety Review Board Charter (`CSRB-2026-01`)**:
   - Independent 3-physician medical board (Jordan Medical Association licensed) with veto power over any clinical or triage guidance text.

---

## 5. Permitted Pilot Activities by Phase / Mode

The pilot operates strictly across three gated operational modes. Advancement between modes requires formal steering committee sign-off.

```mermaid
stateDiagram-v2
    [*] --> ModeA: MoH Protocol & Facility Sign-Off
    state "Mode A: Directory & First-Aid Info" as ModeA {
        PublicFacilityDirectory
        VerifiedERCapabilities
        OnCallPharmacies
        MoHCertifiedFirstAid
        Direct911Dialing
    }
    ModeA --> Gate1: Audit Pass & Success Metrics Met
    state "Gate 1 Review" as Gate1
    Gate1 --> ModeB: CDD & Steering Committee Approval
    state "Mode B: Controlled Simulated Emergencies" as ModeB {
        ClosedVettedVolunteerCohort
        SyntheticIncidentsOnly
        SimulatedIncidentWatermarking
        GeofencedDispatchRadius
        DedicatedSupervisorOverride
    }
    ModeB --> Gate2: Zero Clinical/Safety Incident Pass
    state "Gate 2 Review" as Gate2
    Gate2 --> ModeC: Formal Ministerial & Joint Operations Decree
    state "Mode C: Operational Integration" as ModeC {
        RestrictedShadowDispatch
        DirectLiaisonDesk
        MutualTLSEmergencyGateway
    }
```

### Detailed Mode Breakdown:

### Mode A: Public Facility Directory & Certified First-Aid

- **Target Audience**: General public within pilot zones (up to 5,000 enrolled citizen testers).
- **Permitted Capabilities**:
  - Geospatial search of nearest verified emergency departments, comprehensive health centers, and on-call pharmacies.
  - Inspection of facility capabilities (e.g. Catheterization lab, pediatric ICU, snakebite antivenom availability).
  - Access to offline-capable, MoH-approved first-aid guides (CPR steps, severe hemorrhage control, choking, burns).
  - Prominent, persistent single-tap direct connection to Jordan National Emergency (911).
- **Prohibited Capabilities**:
  - Citizen emergency request submission.
  - Responder tracking or dispatch.

### Mode B: Controlled Simulated Emergency Operations

- **Target Audience**: Closed, pre-vetted cohort (50 JRCS/Medical Student volunteer responders, 10 facility dispatch coordinators, 100 designated citizen simulation actors).
- **Permitted Capabilities**:
  - Synthetic incident generation by authorized test controllers using standardized simulation scripts.
  - Volunteer responder proximity notification, acceptance, and en-route navigation to simulation mannequins.
  - Incident status lifecycle updates (`ASSIGNED`, `EN_ROUTE`, `ON_SCENE`, `SIMULATION_RESOLVED`).
- **Enforced Guardrails**:
  - Persistent UI banner: `[⚠️ SIMULATED PILOT EXERCISE - NO REAL DISPATCH]`.
  - Automatic suppression of emergency sirens or public audio alerts that could cause panic.
  - Proximity cap: Responders cannot be alerted more than $2.5\text{ km}$ from the synthetic incident location.

### Mode C: Authorized Operational Integration

- **Status**: **Gated / Prohibited during initial pilot launch**.
- **Prerequisites for Activation**:
  - Minimum 30 calendar days of error-free operation in Mode B.
  - Written joint decree signed by the Minister of Health and Director General of Civil Defense.
  - Physical presence of a CDD Liaison Officer in the MED-RESCUE operations center.

---

## 6. Operational Responsibilities & Command Structure

```
+------------------------------------------------------------------------------------+
|                       PILOT COMMAND & CONTROL STRUCTURE                            |
+------------------------------------------------------------------------------------+
|  1. PILOT PROGRAM DIRECTOR (Healthcare Tech Lead)                                  |
|     - Overall program governance, inter-agency reporting, budget, press embargo.   |
|                                                                                    |
|  2. MEDICAL SAFETY OFFICER (Emergency Physician - JMA Board Certified)             |
|     - Absolute authority to freeze or abort pilot if patient safety is threatened. |
|     - Reviews any citizen-reported medical confusion or near-miss.                 |
|                                                                                    |
|  3. TECHNICAL OPERATIONS LEAD (Senior DevOps & Infrastructure Engineer)             |
|     - Platform uptime, database integrity, geo-fence enforcement, kill-switch.     |
|                                                                                    |
|  4. FIELD DISPATCH CONTROLLER (JRCS Senior Operations Supervisor)                  |
|     - Coordinates simulation exercises, manages responder staging, monitors 911.   |
|                                                                                    |
|  5. PRIVACY & COMPLIANCE OFFICER (Legal Counsel - Jordan PDPL)                     |
|     - Audit logs review, consent verification, data subject request handling.     |
+------------------------------------------------------------------------------------+
```

---

## 7. Incident Escalation Procedures (Life-Safety & Technical)

```mermaid
flowchart TD
    TRIGGER{"Incident Trigger Detected"}

    TRIGGER -->|Real-world Emergency Occurs during Drill| ESC_MED["LEVEL 1: CLINICAL / LIFE-SAFETY ESCALATION"]
    TRIGGER -->|Technical Fault / Geo-fence Breach| ESC_TECH["LEVEL 2: TECHNICAL ESCALATION"]
    TRIGGER -->|Data Leak / Unauthorized Access| ESC_PRIV["LEVEL 3: PRIVACY / PDPL ESCALATION"]

    ESC_MED --> S1["1. Immediately HALT simulation drill"]
    S1 --> S2["2. Dial 911 (Civil Defense) via dedicated priority link"]
    S2 --> S3["3. Deploy JRCS safety physician on scene"]
    S3 --> S4["4. Notify Pilot Director & MoH Liaison within 15 min"]

    ESC_TECH --> T1["1. Execute automated kill-switch if dispatch misbehaves"]
    T1 --> T2["2. Fall back to Mode A (Directory-only)"]
    T2 --> T3["3. Alert On-Call DevOps Team via PagerDuty"]

    ESC_PRIV --> P1["1. Terminate affected user sessions"]
    P1 --> P2["2. Preserve cryptographically signed audit logs"]
    P2 --> P3["3. Submit Article 13 notification to MoDEE within 72 hrs"]
```

### Escalation Matrix & Contact Protocol:

| Level       | Severity Classification   | Trigger Conditions                                                                                                   | Max Response Time       | Escalation Authority                        |
| :---------- | :------------------------ | :------------------------------------------------------------------------------------------------------------------- | :---------------------- | :------------------------------------------ |
| **P0-Life** | Real-World Medical Event  | Injury during exercise, citizen bystander mistaking drill for real incident.                                         | **Immediate (< 1 min)** | CDD 911 Dispatcher & Medical Safety Officer |
| **P0-Tech** | Platform Safety Failure   | Simulated incident emitted outside test tenant, WebSocket broadcast storm, 500 server errors on emergency directory. | **< 5 minutes**         | Technical Operations Lead                   |
| **P1-Data** | Privacy / Security Breach | Unauthorized access to responder location logs, failure of consent encryption.                                       | **< 30 minutes**        | Privacy & Compliance Officer                |
| **P2-Ops**  | Facility Data Error       | Facility phone disconnected, ER capability discrepancy reported by user.                                             | **< 4 hours**           | Facility Operations Liaison                 |

---

## 8. Technical Support Responsibilities & Operating Model

- **Operating Hours**:
  - Mode A: 24/7 technical monitoring (Automated uptime checks, Prometheus/Alertmanager).
  - Mode B: Field drills conducted strictly between 09:00 and 17:00, Sundays through Thursdays, under active supervisor presence.
- **Support Channels**:
  - In-App Bug & Feedback Widget (bilingual Arabic/English, screenshotted, PII-scrubbed).
  - Dedicated Pilot Support Hotline: Amman local landline (`+962 6 500 XXXX`).
  - Field Support WhatsApp/Signal Emergency Desk (restricted to verified responders & facility leads).
- **Mean Time to Resolution (MTTR) Targets**:
  - Directory data inaccuracy correction: $\le 2\text{ hours}$.
  - Client app crash / regression fix: $\le 24\text{ hours}$ (via hotfix over-the-air or app store release).

---

## 9. Data Privacy Notices & Jordan PDPL Compliance

In accordance with **Jordan's Personal Data Protection Law (PDPL) No. 24 of 2023**, the pilot enforces data minimization, purpose limitation, and strict domestic residency.

### Key Privacy Provisions:

1. **No Sensitive Medical Record Storage**: The platform does **not** collect or store personal electronic health records (EHR), clinical diagnoses, or long-term prescription histories during the pilot.
2. **Duty-Bound Responder Geolocation**:
   - Location tracking is only activated when an authorized responder explicitly switches to `ON_DUTY` during a scheduled simulation drill.
   - Tracking terminates immediately upon `OFF_DUTY` transition or session expiration.
   - Coordinate histories are salted, hashed, and purged automatically after 24 hours.
3. **Data Localization**: All pilot databases, Redis caches, and log repositories are hosted strictly within sovereign Jordanian data center boundaries (or dedicated sovereign cloud compliant with MoDEE directives). Zero international transfers of personal data.
4. **Transparent Privacy Notice (Bilingual)**:
   - Explicitly outlines that users are participating in a **controlled research and evaluation pilot**.
   - Identifies the Data Controller: _MED-RESCUE Pilot Consortium, Amman, Jordan_.
   - Details user rights under PDPL Article 6: Right to withdraw consent, right to access stored data, right to immediate erasure.

---

## 10. Consent Processes & Enrollment Workflows

```mermaid
sequenceDiagram
    autonumber
    actor User as Citizen / Responder Participant
    participant App as MED-RESCUE Mobile Client
    participant API as Secure Backend API
    participant Audit as Cryptographic Audit Store

    User->>App: Launch App & Select Language (Arabic/English)
    App->>User: Display Clear Pilot Disclosure & Safety Disclaimer
    Note over User,App: Highlight: "NOT A REPLACEMENT FOR 911"
    User->>App: Review Bilingual Consent Form (Arabic Primary)
    User->>App: Tap "Accept & Join Pilot Program"
    App->>API: POST /api/v1/auth/consent (Device ID, Timestamp, ConsentVersion)
    API->>Audit: Record HMAC-SHA256 Signed Consent Event
    API-->>App: Issue Scoped Pilot Token (Role: PILOT_USER)
    App-->>User: Open Mode A (Verified Facility Directory)
```

### Consent Guardrails:

- **Prohibition of Dark Patterns**: Consent check-boxes are unselected by default. Rejection of participation allows continued guest viewing of emergency phone numbers and offline first-aid guides.
- **Minor Protection**: Explicit validation that participant is $\ge 18$ years of age.
- **Revocation Workflow**: One-tap "Leave Pilot Program & Delete My Data" in application settings triggers immediate soft-deletion and hard purge within 60 minutes.

---

## 11. Incident Reporting & Feedback Loops

Any anomaly, near-miss, or technical failure during the pilot must be reported through a formal standardized feedback loop:

1. **Daily Operational Standup**: Every morning at 08:30 during Mode B testing to review preceding day's simulation logs, latency percentiles, and facility updates.
2. **Rapid Incident Form (`MED-FORM-INC-01`)**: Field responders and dispatchers submit issues directly through the app or physical triplicate incident logs kept at each facility desk.
3. **Weekly Safety Review**: Chaired by the Medical Safety Officer and CDD Liaison to examine all user feedback and determine if any metric breaches safety margins.

---

## 12. Program Rollback & Emergency Termination Triggers

The Pilot Management Office retains unconditional authority to rollback or abort the pilot under defined safety conditions (detailed in `MED-PILOT-RBK-001`).

### Instant Termination Triggers (Red Line):

- Any instance where a citizen in a real medical emergency mistakenly attempted to rely on MED-RESCUE instead of dialing 911.
- Any unauthorized communication or simulated signal reaching the active Civil Defense 911 dispatch lines.
- Any unauthorized publication of unvetted medical or pharmacological recommendations.
- Failure of geospatial fencing resulting in simulation exercises occurring outside authorized zones.
