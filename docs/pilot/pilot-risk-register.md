# MED-RESCUE Controlled Pilot Risk Register: Jordan

**Document ID**: `MED-PILOT-RSK-004`  
**Version**: 1.0.0  
**Jurisdiction**: Hashemite Kingdom of Jordan  
**Scope**: Risk Analysis, Mitigation Matrix, and Safety Contingencies for the Jordan Pilot

---

## 1. Risk Evaluation Methodology

Risks are assessed using a standard $5 \times 5$ Risk Matrix evaluating **Likelihood** ($1 = \text{Rare}$ to $5 = \text{Almost Certain}$) and **Impact** ($1 = \text{Insignificant}$ to $5 = \text{Catastrophic Life-Safety Impact}$).

```
+-----------------------------------------------------------------------------------+
| SEVERITY LEVEL | SCORE RANGE | OPERATIONAL ACTION MANDATE                         |
+-----------------------------------------------------------------------------------+
| CRITICAL       | 15 - 25     | Unacceptable. Pilot mode cannot proceed without    |
|                |             | mandatory preventative physical & logical controls |
| HIGH           | 10 - 14     | Active executive mitigation & daily monitoring     |
| MEDIUM         | 5 - 9       | Standard operating procedure & weekly review       |
| LOW            | 1 - 4       | Routine monitoring and standard audit logging      |
+-----------------------------------------------------------------------------------+
```

---

## 2. Comprehensive Healthcare & Operational Risk Register

### 2.1 Clinical & Patient Life-Safety Risks

| Risk ID         | Risk Description                                                                                               | Inherent Score            | Preventative Mitigation Controls                                                                                                                                                                                                                          | Residual Score         | Trigger Indicator                                                           | Contingency / Fallback Plan                                                                                        | Owner                    |
| :-------------- | :------------------------------------------------------------------------------------------------------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------- | :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :----------------------- |
| **RSK-CLIN-01** | **Citizen relies on pilot app instead of dialing 911** during a life-threatening crisis.                       | **Critical (5 x 5 = 25)** | 1. Persistent, high-contrast red "Call 911" button on all screens.<br>2. Onboarding disclaimer requiring explicit acknowledgment.<br>3. In Mode A, emergency request submission is disabled.<br>4. Prominent banner: _"NOT 911 - CALL 911 FOR AMBULANCE"_ | **Medium (2 x 4 = 8)** | Any user feedback or support call indicating an active medical emergency.   | Immediate support intervention; operator conference-calls 911 directly. App triggers audio prompt: "Call 911 Now". | Medical Safety Officer   |
| **RSK-CLIN-02** | **Erroneous or outdated first-aid guidance** causes improper patient handling (e.g. incorrect burn treatment). | **High (3 x 4 = 12)**     | 1. 100% of guides certified by MoH Emergency Directorate.<br>2. Adheres to Jordan Medical Association validated clinical charter.<br>3. Content strictly locked against user or automated modification.                                                   | **Low (1 x 4 = 4)**    | Clinical board review flags discrepancy or MoH protocol update.             | Emergency hotfix over-the-air update to cached client bundles within 2 hours.                                      | Clinical Lead            |
| **RSK-CLIN-03** | **Facility capability data inaccurate** (e.g. stroke patient directed to hospital with broken CT scanner).     | **High (3 x 4 = 12)**     | 1. Daily telephone & digital verification with participating ER desks.<br>2. Timestamped "Last Verified" badge on every facility record.<br>3. Automatic "Stale" indicator if not verified within 24 hours.                                               | **Low (2 x 2 = 4)**    | Facility reports equipment downtime; user flags incorrect information.      | Automated exclusion of facility from specialized filter until capability is re-verified.                           | Facility Operations Lead |
| **RSK-CLIN-04** | **Volunteer responder exceeds legal scope of practice** (e.g. attempting invasive medical procedures).         | **High (3 x 4 = 12)**     | 1. Responders restricted to JRCS certified BLS First-Aiders.<br>2. Signed code of conduct prohibiting medication administration.<br>3. Responders operate under direct field supervision during Mode B.                                                   | **Low (1 x 4 = 4)**    | Volunteer incident report or supervisor observation of unauthorized action. | Immediate suspension of volunteer; report submitted to JRCS and MoH.                                               | Volunteer Coordinator    |

---

### 2.2 Operational & Public Safety Risks

| Risk ID        | Risk Description                                                                              | Inherent Score            | Preventative Mitigation Controls                                                                                                                                                                                                        | Residual Score         | Trigger Indicator                                               | Contingency / Fallback Plan                                                                                  | Owner                   |
| :------------- | :-------------------------------------------------------------------------------------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------- | :-------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :---------------------- |
| **RSK-OPS-01** | **Simulation drill mistaken for real emergency / terror incident by public**, causing panic.  | **High (4 x 3 = 12)**     | 1. Prior coordination with CDD and local Amman/Irbid police.<br>2. Responders wear high-visibility vests: _"PILOT EXERCISE"_.<br>3. Simulation equipment explicitly tagged.<br>4. Public staging signs displayed in exercise perimeter. | **Low (1 x 3 = 3)**    | Citizen bystander inquiries or calls to police operations room. | Field supervisor immediately addresses bystanders and presents official MoH/CDD authorization letter.        | Field Safety Controller |
| **RSK-OPS-02** | **Simulated emergency signal reaches live CDD 911 CAD**, triggering false ambulance dispatch. | **Critical (5 x 5 = 25)** | 1. Complete physical and network separation from 911 dispatch lines.<br>2. Dispatch engine strictly configured in `EMERGENCY_DISPATCH_MODE=mock`.<br>3. All synthetic payloads cryptographically watermarked.                           | **Low (1 x 5 = 5)**    | CDD Operations Room logs unverified dispatch alert.             | Instant execution of master kill-switch. Formal incident review with CDD Director of Telecom.                | Tech Ops Lead           |
| **RSK-OPS-03** | **Real-world accident occurs during Mode B simulation drill** in the exercise perimeter.      | **Critical (3 x 5 = 15)** | 1. Dedicated Field Safety Physician assigned to each drill.<br>2. Instant "ABORT DRILL" button in all responder applications.<br>3. Direct priority radio link to CDD central dispatch.                                                 | **Low (1 x 5 = 5)**    | Responder or supervisor visual observation of injury or crisis. | Instantaneous drill termination; responders switch to first-aid stabilization under arriving CDD paramedics. | Field Safety Controller |
| **RSK-OPS-04** | **Volunteer responder involved in traffic collision** while traveling to simulation site.     | **High (3 x 4 = 12)**     | 1. Strict ban on emergency driving, vehicle sirens, or speeding.<br>2. Simulation drills focus on pedestrian staging within localized hubs.<br>3. Comprehensive third-party personal injury insurance active.                           | **Medium (2 x 3 = 6)** | Responder fails to arrive; accident report logged.              | Commercial insurance claim initiated; transport safety review convened.                                      | Pilot Program Director  |

---

### 2.3 Data Privacy & Regulatory Risks (Jordan PDPL 2023)

| Risk ID         | Risk Description                                                                  | Inherent Score        | Preventative Mitigation Controls                                                                                                                                                                                            | Residual Score      | Trigger Indicator                                              | Contingency / Fallback Plan                                                    | Owner                |
| :-------------- | :-------------------------------------------------------------------------------- | :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------ | :------------------------------------------------------------- | :----------------------------------------------------------------------------- | :------------------- |
| **RSK-PRIV-01** | **Responder tracked outside authorized duty hours**, violating privacy rights.    | **High (4 x 3 = 12)** | 1. Mobile app terminates GPS pings upon "End Duty" or session timeout.<br>2. Backend API rejects location telemetry from inactive duty sessions.<br>3. Automated test suite validates zero post-session coordinate storage. | **Low (1 x 3 = 3)** | Audit log shows location ping with inactive duty session ID.   | Backend immediately drops telemetry and flags security anomaly; user notified. | Security Architect   |
| **RSK-PRIV-02** | **Inadvertent ingestion of sensitive citizen health records (EHR)**.              | **High (3 x 4 = 12)** | 1. Incident forms have zero fields for medical history or civil ID.<br>2. Input sanitizers strip medical terminology from free-text notes.<br>3. Database schema forbids EHR storage in pilot tenant.                       | **Low (1 x 4 = 4)** | Data classification scanner detects medical terms in feedback. | Automatic scrubbing of field; record sent to Privacy Officer for verification. | Data Protection Lead |
| **RSK-PRIV-03** | **Cross-border transmission of personal data**, violating Jordan PDPL Article 18. | **High (3 x 4 = 12)** | 1. Hosting strictly located within domestic Jordanian data center.<br>2. Egress firewalls block unauthorized external data channels.<br>3. No international analytics or third-party telemetry SDKs enabled.                | **Low (1 x 4 = 4)** | Network egress monitor detects non-domestic data transfer.     | Immediate firewall block; investigation opened under MoDEE reporting protocol. | Cloud Architect      |

---

### 2.4 Technical & Infrastructure Risks

| Risk ID         | Risk Description                                                                    | Inherent Score         | Preventative Mitigation Controls                                                                                                                                                       | Residual Score      | Trigger Indicator                                                                 | Contingency / Fallback Plan                                                                        | Owner               |
| :-------------- | :---------------------------------------------------------------------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------ | :-------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- | :------------------ |
| **RSK-TECH-01** | **Backend API crash or database connection saturation** during peak pilot activity. | **High (4 x 3 = 12)**  | 1. PgBouncer connection pooling enabled in transaction mode.<br>2. 4 Gunicorn workers with async Uvicorn handling load.<br>3. Redis caching with failover for facility search queries. | **Low (1 x 3 = 3)** | Prometheus alert: `HighHttp5xxErrorRate` ($> 1\%$) or pool saturation ($> 85\%$). | Automated horizontal container scaling; cached static fallback served to clients.                  | DevOps Lead         |
| **RSK-TECH-02** | **Cellular network failure / dead zone in pilot area** prevents data access.        | **Medium (4 x 2 = 8)** | 1. Complete offline caching of facility directory and first-aid guide.<br>2. Seamless client fallback to local SQLite datastore.                                                       | **Low (2 x 1 = 2)** | Network connection dropped; offline mode active indicator.                        | App informs user of offline state and maintains full access to cached phone numbers and first-aid. | Mobile Lead         |
| **RSK-TECH-03** | **Push notification delivery delay** for simulated incident alerts.                 | **Medium (3 x 3 = 9)** | 1. Dual delivery pathway: FCM push + persistent WebSocket channel.<br>2. Fallback SMS gateway configured for high-priority alerts.<br>3. Delivery telemetry tracked in Prometheus.     | **Low (1 x 3 = 3)** | Notification latency exceeds $5\text{ seconds}$.                                  | Switch dispatch channel to direct WebSocket priority broadcast.                                    | Infrastructure Lead |

---

## 3. Risk Governance & Escalation Triggers

- **Daily Risk Review**: Field Safety Controller logs daily incident count and flags near-misses.
- **Red-Line Kill-Switch Trigger**: If any risk marked **Critical** triggers its unmitigated condition (e.g., RSK-OPS-02 or RSK-CLIN-01), the Pilot Director holds executive authority to halt operations immediately.
