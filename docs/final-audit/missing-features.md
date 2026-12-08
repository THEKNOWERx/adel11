# MED-RESCUE — Missing, Incomplete & Roadmap Features Analysis

**Audit Date**: November 21, 2026  
**Auditor**: Independent Principal Software Engineer & Technical Auditor

This document itemizes functionality that is currently missing, partially implemented, or intentionally deferred, detailing the clinical, legal, or technical rationale for each omission.

---

### 1. Intentionally Excluded or Deferred Features (Safety & Policy)

| Feature                         | Intended Capability                                                                                | Current Status          | Exclusion Justification                                                                                                                                                                          |
| :------------------------------ | :------------------------------------------------------------------------------------------------- | :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Direct CDD 911 CAD Dispatch** | Automated transmission of incident payload into Jordan Civil Defense national CAD dispatch systems | **Deferred to Phase 3** | **CRITICAL SAFETY POLICY**: Automated API dispatch to national 911 services is prohibited by Jordan civil defense regulations prior to formal operational testing and signed bilateral protocol. |
| **Automated Diagnostic Triage** | Algorithm offering definitive diagnosis or treatment advice                                        | **PROHIBITED**          | **CLINICAL GOVERNANCE**: The Medical Safety Charter strictly prohibits software from making diagnostic claims or replacing licensed physicians.                                                  |
| **Real-Time Live Bed Counters** | Automated live hospital bed occupancy counters                                                     | **Deferred to Phase 3** | **ANTI-FALSIFICATION POLICY**: Displaying unverified hospital bed counts could divert citizens away from the closest emergency department based on erroneous data.                               |

---

### 2. Functional Capabilities Incomplete in Current Baseline

#### A. Spoken Turn-by-Turn Audio Navigation

- **Current State**: Citizen and Responder apps render interactive vector maps with geodesic routing vectors, destination facility cards, and distance/ETA calculations.
- **Missing**: Spoken voice prompts ("In 200 meters turn right on Zahran Street").
- **Phase Target**: Phase 2 Mobile Navigation Enhancements.
- **Workaround**: Standard 1-tap handoff button opening device native maps (Google Maps / Apple Maps / Waze) with precise latitude/longitude coordinates.

#### B. WhatsApp Business Emergency Broadcast Gateway

- **Current State**: System dispatches in-app WebSocket alerts, Push Notifications (FCM/APNs), and Telecom SMS OTP messages.
- **Missing**: Interactive WhatsApp bot for emergency facility lookups without app installation.
- **Phase Target**: Phase 2 Public Reach Expansion.
- **Workaround**: Lightweight responsive web portal (`apps/admin-dashboard` or PWA) accessible via mobile browser.

#### C. Multi-Responder Squad Coordination

- **Current State**: Assignment engine supports assigning one primary accredited first responder to an emergency incident run.
- **Missing**: Multi-responder squad coordination (e.g., dispatching two EMTs, one triage physician, and one transport ambulance to a single multi-casualty incident).
- **Phase Target**: Phase 2 Incident Management Expansion.
- **Workaround**: Dispatchers can create linked sub-incidents in the Admin Operations Dashboard.

#### D. Offline Map Tile Pre-Caching

- **Current State**: Facility metadata, phone numbers, governorates, and first aid guides are cached locally in SQLite/AsyncStorage for 100% offline access. Vector map tiles require initial network fetch.
- **Missing**: Pre-bundled vector tile packages for the entire geographic territory of Jordan (Amman, Zarqa, Irbid, Aqaba).
- **Phase Target**: Phase 2 High-Availability Pack.
- **Workaround**: Fallback to structured text-based facility cards with phone dialing and compass direction indicator when offline.

---

### 3. Missing Infrastructure & Automation Elements

1. **Kubernetes Production Helm Charts**:
   - Current infrastructure relies on Docker Compose production configurations. For multi-node nationwide cluster scaling, Kubernetes Helm manifests are required.
2. **Third-Party Payment Gateway**:
   - Intentionally omitted; MED-RESCUE is a public emergency healthcare platform and contains zero commercial billing or paywalled emergency triage.
