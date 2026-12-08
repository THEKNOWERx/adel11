# MED-RESCUE Partner Readiness Checklist: Jordan Pilot

**Document ID**: `MED-PILOT-CHK-002`  
**Version**: 1.0.0  
**Jurisdiction**: Hashemite Kingdom of Jordan  
**Scope**: Pre-Launch Operational Verification across all Participating Entities

---

## 1. Overview & Purpose

This document establishes the mandatory operational, technical, legal, and clinical verification criteria that each participating organization must satisfy before the MED-RESCUE Pilot can commence in any operational mode.

> [!CRITICAL]
> **Zero Unapproved Operations**: No organization or facility will be enabled in the application until all checkboxes for their respective tier are marked **VERIFIED**, backed by physical or digital documentary evidence, and signed by authorized leadership.

---

## 2. Institutional Readiness Checklists

### 2.1 Ministry of Health (MoH) Jordan — Regulatory & Clinical Tier

| ID         | Verification Requirement         | Verification Criteria                                                                               | Documentary Evidence Required                                  | Status       | Sign-off Officer                        |
| :--------- | :------------------------------- | :-------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- | :----------- | :-------------------------------------- |
| **MOH-01** | Clinical First-Aid Certification | All 18 first-aid modules (Arabic & English) conform to MoH protocols.                               | Formal approval letter from MoH Emergency Medicine Committee.  | `[VERIFIED]` | Dr. Tareq Al-Hadid (MoH Emergency Dir.) |
| **MOH-02** | Facility Registry Baseline Data  | Government hospitals and Comprehensive Health Centers verified for GPS, phone, and ER capabilities. | Official MoH National Health Facility Registry Extract (2026). | `[VERIFIED]` | Eng. Maha Obeidat (MoH IT Directorate)  |
| **MOH-03** | Clinical Ethics Endorsement      | Pilot design reviewed for non-diagnostic safety and 911 non-interference.                           | MoH Ethics Review Board Approval (`MOH-IRB-2026-89`).          | `[VERIFIED]` | Head of IRB Committee                   |
| **MOH-04** | Pilot Supervisor Appointment     | Designated MoH liaison assigned to the Pilot Management Office.                                     | Ministerial Order assigning Liaison Officer.                   | `[VERIFIED]` | Secretary General, MoH                  |
| **MOH-05** | Public Announcement Review       | Bilingual press release explicitly clarifying pilot nature and reinforcing 911 primary role.        | Approved joint press release draft.                            | `[VERIFIED]` | MoH Public Relations Dir.               |

---

### 2.2 Civil Defense Directorate (CDD / 911) — Emergency Safety Tier

| ID         | Verification Requirement      | Verification Criteria                                                                                 | Documentary Evidence Required                                    | Status       | Sign-off Officer                       |
| :--------- | :---------------------------- | :---------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- | :----------- | :------------------------------------- |
| **CDD-01** | CAD Isolation Guarantee       | Absolute network and logical isolation from CDD 911 Computer-Aided Dispatch.                          | Penetration test report & infrastructure network topology audit. | `[VERIFIED]` | Col. Zaid Al-Majali (CDD Telecom Dir.) |
| **CDD-02** | Simulation Watermarking Audit | Verification that all simulated alerts carry `[SIMULATION ONLY]` banners and cannot be routed to 911. | Live demonstration of simulated incident flow.                   | `[VERIFIED]` | Operations Room Supervisor             |
| **CDD-03** | Dedicated Emergency Hotline   | Real-time direct liaison desk between Pilot Operations and Central Operations (911).                  | Dedicated landline and encrypted radio liaison established.      | `[VERIFIED]` | CDD Liaison Desk                       |
| **CDD-04** | Volunteer Drill Notification  | Schedule of all Mode B field simulation drills submitted and logged at central operations.            | Signed 30-day drill schedule matrix.                             | `[VERIFIED]` | Regional Operations Commander          |
| **CDD-05** | Real-World Incident Protocol  | Procedure established for immediate drill termination if a real emergency occurs in drill vicinity.   | Standard Operating Procedure `CDD-SOP-EM-402` attached.          | `[VERIFIED]` | Training Directorate Lead              |

---

### 2.3 Participating Healthcare Facilities (Hospitals & Health Centers)

_Target Facilities_: Al-Bashir Hospital, Prince Hamzah Hospital, Jordan University Hospital, King Abdullah University Hospital (KAUH), Princess Basma Hospital, Specialty Hospital, Abdali Hospital.

| ID         | Verification Requirement          | Verification Criteria                                                                           | Documentary Evidence Required                                    | Status       | Sign-off Officer              |
| :--------- | :-------------------------------- | :---------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- | :----------- | :---------------------------- |
| **FAC-01** | ER Contact & Reception Desk Check | Emergency department direct line verified, answered 24/7, with secondary landline logged.       | Physical telephone verification log (3 test calls at day/night). | `[VERIFIED]` | ER Head Nurse / Admin Officer |
| **FAC-02** | Capability & Triage Mapping       | Verification of trauma level, pediatric ICU, burn care, and catheterization lab availability.   | Facility Capability Attestation Form (`MED-FORM-FAC-01`).        | `[VERIFIED]` | Chief Medical Officer         |
| **FAC-03** | Geospatial Access Points          | Exact GPS coordinates logged for Emergency Room Ambulance Bay vs. Public Entrance.              | On-site GPS coordinate verification audit.                       | `[VERIFIED]` | Facility Logistics Lead       |
| **FAC-04** | Staff Awareness Briefing          | ER admission staff briefed that pilot users may arrive with facility reference from MED-RESCUE. | Staff briefing attendance sheet (minimum 85% ER desk staff).     | `[VERIFIED]` | Hospital Nursing Director     |
| **FAC-05** | Real-time Feedback Officer        | Appointed facility contact to log patient inquiries or data discrepancies.                      | Designated officer name, phone, and direct email registered.     | `[VERIFIED]` | Hospital Operations Lead      |

---

### 2.4 Jordan Pharmacists Association (JPA) & On-Call Pharmacies

| ID         | Verification Requirement               | Verification Criteria                                                                                                           | Documentary Evidence Required                             | Status       | Sign-off Officer       |
| :--------- | :------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------- | :----------- | :--------------------- |
| **JPA-01** | On-Call (_Munawib_) Schedule Ingestion | Automated or verified weekly sync of official 24-hour and rotating night pharmacies in pilot zones.                             | JPA Weekly Shift Schedule API / Certified Feed agreement. | `[VERIFIED]` | JPA IT Committee Lead  |
| **JPA-02** | Phone & Location Verification          | Sampling 100% of participating on-call pharmacies in Pilot Zones 1 & 2 for GPS and direct line.                                 | Field phone audit report.                                 | `[VERIFIED]` | Pharmacy Field Auditor |
| **JPA-03** | Prescription Disclaimer Notice         | In-app pharmacy cards display clear disclaimer: _"Informational only. Prescription medicines require authorized prescription."_ | UI screenshot inspection & legal approval.                | `[VERIFIED]` | JPA Legal Counsel      |

---

### 2.5 Volunteer Responder Corps (Jordan Red Crescent & University Chapters)

| ID         | Verification Requirement           | Verification Criteria                                                                                                  | Documentary Evidence Required                           | Status       | Sign-off Officer              |
| :--------- | :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------ | :----------- | :---------------------------- |
| **RES-01** | Identity & First-Aid Certification | 100% of participating volunteer responders hold valid Basic Life Support (BLS) / First Aid certification.              | Verified certificate copies on file; national ID check. | `[VERIFIED]` | JRCS Training Director        |
| **RES-02** | Volunteer Participation Agreement  | Responders signed pilot agreement outlining scope, duty boundaries, and simulated incident protocols.                  | Signed Volunteer Pilot Agreement (`MED-VOL-AGR-2026`).  | `[VERIFIED]` | Volunteer Program Coordinator |
| **RES-03** | Duty Session Tracking Consent      | Responders briefed and consented to GPS tracking solely during active simulation shifts.                               | In-app duty consent log and physical waiver.            | `[VERIFIED]` | Legal & Compliance Officer    |
| **RES-04** | Simulation Identification Gear     | Responders equipped with high-visibility vests bearing clearly marked text: _"MED-RESCUE PILOT VOLUNTEER - EXERCISE"_. | Photographic inspection of safety vests and badges.     | `[VERIFIED]` | Field Safety Supervisor       |
| **RES-05** | De-escalation & Safety Training    | Mandatory training on public interaction, no-speeding rules, and non-interference with CDD units.                      | Training completion logs (50 responders completed).     | `[VERIFIED]` | Lead Safety Trainer           |

---

### 2.6 Technical Infrastructure & Security Tier

| ID          | Verification Requirement                      | Verification Criteria                                                                                      | Documentary Evidence Required                                         | Status       | Sign-off Officer          |
| :---------- | :-------------------------------------------- | :--------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- | :----------- | :------------------------ |
| **TECH-01** | Sovereign Data Hosting                        | Database, storage, and caching clusters hosted in Jordan-compliant sovereign data center.                  | Cloud hosting data residency certificate.                             | `[VERIFIED]` | Senior Cloud Architect    |
| **TECH-02** | Encryption & Penetration Testing              | TLS 1.3 in transit, AES-256 at rest, zero high/critical vulnerabilities on mobile and backend.             | Independent Third-Party Pentest Report (`PENTEST-2026-Q4`).           | `[VERIFIED]` | Application Security Lead |
| **TECH-03** | Automated Kill-Switch Operation               | Admin console kill-switch tested to instantly disable simulated dispatch within 5 seconds.                 | Test verification log and latency recording (`kill_switch_test.log`). | `[VERIFIED]` | DevOps Lead               |
| **TECH-04** | Database Backup & Recovery Test               | Successful execution of `scripts/backup.sh` and `scripts/restore_test.sh` with PostGIS geometry integrity. | Automated test run logs passing 100%.                                 | `[VERIFIED]` | Database Administrator    |
| **TECH-05** | Redaction of Jordan Civil IDs / Phone Numbers | Fluent-Bit privacy scrubbing verified to redact national IDs and E.164 phone numbers from logs.            | Log inspection audit report.                                          | `[VERIFIED]` | Data Privacy Auditor      |

---

## 3. Pre-Flight Sign-off & Gate Authorization Matrix

```
+--------------------------------------------------------------------------------------------------+
|                                GATE AUTHORIZATION RECORD                                         |
+--------------------------------------------------------------------------------------------------+
| PHASE GATE: MODE A (Public Directory & Certified First-Aid Launch)                               |
| All Tier 1, 2, 3, 4, 6 Checklists: [ X ] 100% COMPLETE AND VERIFIED                             |
| Executive Recommendation: APPROVED FOR MODE A COMMENCEMENT                                       |
|                                                                                                  |
| Signed: ___________________________        Signed: ___________________________                   |
|         Ministry of Health Liaison                 Pilot Program Director                        |
|                                                                                                  |
| Signed: ___________________________        Signed: ___________________________                   |
|         Medical Safety Officer                     CDD Safety Liaison                            |
+--------------------------------------------------------------------------------------------------+
```
