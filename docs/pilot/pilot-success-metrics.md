# MED-RESCUE Controlled Pilot Success Metrics & Evaluation Framework

**Document ID**: `MED-PILOT-MET-005`  
**Version**: 1.0.0  
**Jurisdiction**: Hashemite Kingdom of Jordan  
**Scope**: Evaluation Framework, Measurement Instruments, and Phase-Gate Criteria

---

## 1. Overview & Evaluation Principles

The MED-RESCUE Pilot Program employs an evidence-based measurement methodology to evaluate clinical safety, technical robustness, user experience, and regulatory adherence.

### Measurement Rules:

1. **Zero Fabricated Claims**: No metric regarding emergency response time reduction will be asserted without validated baseline data collected from control groups and verified by independent observers.
2. **Privacy-Preserving Telemetry**: Metrics are aggregated without logging personally identifiable information (PII) or protected health information (PHI).
3. **Objective Phase-Gating**: Promotion between pilot modes requires meeting 100% of the defined Minimum Acceptance Thresholds.

---

## 2. Core Metrics Matrix

```mermaid
mindmap
  root((Pilot Evaluation Framework))
    Onboarding & Usability
      User Onboarding Rate
      First-Time Completion Time
      Bilingual Comprehension
    Search & Directory Efficacy
      Facility Search Success Rate
      Search Query Latency
      Filtering Accuracy
    Data Freshness & Integrity
      Facility Phone Accuracy
      Specialty Capability Accuracy
      On-Call Pharmacy Freshness
    System & Service Stability
      API Uptime SLA
      Crash-Free User Sessions
      Offline Fallback Success
    Workflow & Operational Reliability
      Simulation Alert Delivery Time
      Responder Acceptance Rate
      Status Transition Completion
    Privacy & Regulatory Safety
      Zero Real 911 Dispatches
      Zero Duty Leakage
      Zero PDPL Complaints
```

### Detailed Metric Definitions & Target Thresholds:

| Metric Category               | Metric Name                           | Definition & Measurement Formula                                                                        | Data Source / Instrument                   | Minimum Acceptance (Gate) | Target Objective         |
| :---------------------------- | :------------------------------------ | :------------------------------------------------------------------------------------------------------ | :----------------------------------------- | :------------------------ | :----------------------- |
| **1. User Onboarding**        | **Onboarding Success Rate**           | $\frac{\text{Users completing consent \& initial screen}}{\text{Total users launching app}} \times 100$ | Mobile Analytics (Anonymized)              | $\ge 85\%$                | $\ge 92\%$               |
|                               | **Consent Comprehension Score**       | Post-onboarding question: _"Did you understand that this app does not replace 911?"_                    | In-app 1-question check                    | $\ge 98\%$                | $100\%$                  |
|                               | **Time to First Facility Search**     | Duration from app launch to first search interaction                                                    | Client telemetry                           | $\le 45\text{ seconds}$   | $\le 25\text{ seconds}$  |
| **2. Search Success**         | **Facility Search Success Rate**      | $\frac{\text{Searches resulting in facility selection}}{\text{Total facility searches}} \times 100$     | Backend API Query Logs                     | $\ge 80\%$                | $\ge 90\%$               |
|                               | **Search Response Latency (p95)**     | 95th percentile duration of geospatial query execution                                                  | Prometheus Backend Exporter                | $\le 200\text{ ms}$       | $\le 80\text{ ms}$       |
|                               | **Capability Filter Accuracy**        | Correct matching of specialized facility tags (e.g. Catheterization, Burns)                             | Physical field audit / mystery shopper     | $100\%$                   | $100\%$                  |
| **3. Facility Data Accuracy** | **Emergency Phone Accuracy**          | Verified percentage of active, answered facility telephone lines                                        | Triplicate weekly phone audit log          | $\ge 95\%$                | $\ge 99\%$               |
|                               | **Operating Hours Freshness**         | Percentage of facility records matching verified operating hours                                        | On-site inspector check                    | $\ge 98\%$                | $100\%$                  |
|                               | **On-Call Pharmacy Match Rate**       | Consistency between app listings and official JPA weekend rosters                                       | Weekly JPA schedule audit                  | $\ge 95\%$                | $\ge 98\%$               |
| **4. Application Stability**  | **System Availability (Uptime)**      | $\frac{\text{Uptime Hours}}{\text{Total Hours in Period}} \times 100$                                   | Prometheus Alertmanager                    | $\ge 99.5\%$              | $\ge 99.9\%$             |
|                               | **Crash-Free Session Rate**           | $\frac{\text{Sessions without fatal error}}{\text{Total mobile sessions}} \times 100$                   | Native Crash Reporter (Sentry self-hosted) | $\ge 99.0\%$              | $\ge 99.7\%$             |
|                               | **Offline Fallback Reliability**      | Successful retrieval of cached directory during simulated network outage                                | QA test drill logs                         | $100\%$                   | $100\%$                  |
| **5. Workflow Reliability**   | **Simulation Alert Latency (p95)**    | Time from incident broadcast to responder device notification                                           | Push telemetry / WebSocket logs            | $\le 3.0\text{ seconds}$  | $\le 1.5\text{ seconds}$ |
|                               | **Status Lifecycle Completion**       | Percentage of drills successfully reaching `SIMULATION_COMPLETED`                                       | Mode B drill audit logs                    | $\ge 90\%$                | $\ge 96\%$               |
|                               | **False Alert Rejection Rate**        | Prevention of unauthorized or out-of-bounds simulation attempts                                         | Security audit filter                      | $100\%$                   | $100\%$                  |
| **6. Responder Usability**    | **Duty Check-In Ease (SUS Score)**    | System Usability Scale (SUS) survey administered to volunteer responders                                | Standardized 10-item SUS Survey            | $\ge 75$ (Good)           | $\ge 85$ (Excellent)     |
|                               | **Navigation Time to Scene**          | Route efficiency vs. optimal pedestrian path during simulation drills                                   | GPS trace comparison                       | $\ge 85\%$ optimal        | $\ge 92\%$ optimal       |
| **7. Privacy & Regulatory**   | **Zero Unauthorized Pings**           | Location transmissions outside active duty sessions                                                     | PostgreSQL audit query                     | **0 (Zero)**              | **0 (Zero)**             |
|                               | **Data Subject Request Turnaround**   | Time to execute user data deletion or export under Jordan PDPL                                          | Privacy Officer ticket log                 | $\le 24\text{ hours}$     | $\le 4\text{ hours}$     |
|                               | **Regulatory Inquiries / Complaints** | Formal inquiries from MoDEE Data Protection Unit                                                        | Official register                          | **0 (Zero)**              | **0 (Zero)**             |
| **8. User Satisfaction**      | **Citizen Net Promoter Score (NPS)**  | Likelihood to recommend directory and first-aid features                                                | Bi-weekly digital survey                   | $\ge +30$                 | $\ge +50$                |
|                               | **Arabic Linguistic Clarity Rating**  | Percentage of users rating Arabic first-aid text as "Very Clear"                                        | Usability feedback form                    | $\ge 90\%$                | $\ge 95\%$               |

---

## 3. Phase-Gate Evaluation Criteria

Advancement from one pilot phase to the next is governed by mandatory quantitative thresholds:

### Gate 1: Mode A $\longrightarrow$ Mode B Authorization

To activate **Mode B (Controlled Simulation Incidents)**, the pilot must maintain the following for 14 consecutive days in Mode A:

1. System availability $\ge 99.5\%$ with zero data corruption events.
2. Verified facility phone accuracy $\ge 98\%$ across all pilot zone emergency departments.
3. Onboarding comprehension score $100\%$ (zero confusion regarding 911 primary role).
4. Unanimous sign-off from MoH Medical Safety Officer and CDD Liaison Officer.

### Gate 2: Mode B $\longrightarrow$ Mode C Preparation

To qualify for **Mode C (Operational Integration Planning)**:

1. Minimum 50 completed Mode B simulation exercises without a single life-safety breach or safety drill abortion.
2. Zero unauthorized dispatches or transmissions reaching live CDD CAD infrastructure.
3. System alert delivery latency p95 $\le 1.5\text{ seconds}$.
4. Formal written endorsement from the Minister of Health and Director General of Civil Defense.

---

## 4. Continuous Telemetry & Quality Monitoring

- **Automated Daily Metric Digest**: Generated every night at 23:59 via automated script extracting Prometheus timeseries and database aggregate stats into the Pilot Dashboard.
- **Audit Trail Verification**: Weekly manual sampling of 10% of all incident logs, telemetry packets, and feedback tickets to ensure compliance with metric logging integrity.
