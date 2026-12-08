# MED-RESCUE: External Integration Strategy & Boundary Adapters

## 1. Integration Philosophy: Unconnected & Zero-Trust by Default

MED-RESCUE operates in an environment where access to official government and healthcare IT backends may be delayed, rate-limited, partitioned, or subject to strict accreditation.

### Core Architectural Principles

1. **Unconnected by Default**: Every external integration point is implemented behind an abstract Port-and-Adapter (Hexagonal) interface. The default implementation in development, testing, and staging is a strictly isolated **Mock Adapter**.
2. **Never Assume Access to Government APIs**: Software architecture must function autonomously without requiring real-time callbacks from Jordan Civil Defense Directorate (CDD) dispatch servers.
3. **Graceful Degradation to Telephony**: When digital integrations are down or unauthorized, the platform gracefully degrades to protocolized, direct telephone dispatch (`tel:911` for citizens, direct emergency desk lines for hospitals).
4. **Mutual TLS (mTLS) for Production Integrations**: Any live governmental or healthcare facility data bridge requires client certificates, IP whitelisting, and signed payloads.

---

## 2. External Integration Diagram

```mermaid
flowchart LR
    subgraph CorePlatform["MED-RESCUE Core Engine"]
        DispatchService["Dispatch Orchestrator"]
        FacilityService["Facility Registry"]
        RoutingService["Routing & GIS Engine"]
        NotificationService["Notification Engine"]
    end

    subgraph BoundaryAdapters["Boundary Adapters (Ports & Adapters)"]
        CDDAdapter["CDD / 911 Gateway Adapter\n[Port: IEmergencyDispatchGateway]"]
        HospitalAdapter["Hospital Intake Adapter\n[Port: IHospitalStatusGateway]"]
        MapAdapter["Map & Routing Adapter\n[Port: IGeoRoutingGateway]"]
        PushAdapter["Push & SMS Adapter\n[Port: INotificationGateway]"]
    end

    subgraph ExternalWorlds["External Systems (Jordan & Cloud)"]
        CDDLive["Jordan Civil Defense Directorate (911)\n(National Dispatch Center)"]
        HospitalSystems["Hospital Information Systems (HIS)\n(HL7 / FHIR / Custom REST)"]
        TileProviders["Map Providers\n(Mapbox / OpenStreetMap / Google)"]
        TelcoGateways["Push & SMS Networks\n(FCM, APNs, Zain, Orange, Umniah)"]
    end

    DispatchService --> CDDAdapter
    FacilityService --> HospitalAdapter
    RoutingService --> MapAdapter
    NotificationService --> PushAdapter

    CDDAdapter -.->|"Live Mode (mTLS / Authorized Only)"| CDDLive
    HospitalAdapter -.->|"Periodic Sync / Webhooks"| HospitalSystems
    MapAdapter -.->|"Vector Tiles & Matrix API"| TileProviders
    PushAdapter -.->|"High-Priority Push & SMS"| TelcoGateways

    classDef core fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;
    classDef adapter fill:#E0F2FE,stroke:#0284C7,stroke-width:2px,color:#0369A1;
    classDef external fill:#F1F5F9,stroke:#64748B,stroke-width:1px,stroke-dasharray: 5 5,color:#334155;

    class DispatchService,FacilityService,RoutingService,NotificationService core;
    class CDDAdapter,HospitalAdapter,MapAdapter,PushAdapter adapter;
    class CDDLive,HospitalSystems,TileProviders,TelcoGateways external;
```

---

## 3. Detailed Adapter Specifications

### A. Jordan Civil Defense Directorate (CDD / 911) Adapter

- **Port Interface**: `IEmergencyDispatchGateway`
- **Implementations**:
  1. `MockEmergencyDispatchGateway`: Default in development and testing. Records dispatch events to in-memory lists; validates payload schema without network egress.
  2. `StagingSandboxDispatchGateway`: Connects to an isolated sandbox server simulating CDD protocol responses with configurable latency and error rates.
  3. `CertifiedCDDGateway`: Production-only implementation. Utilizes mTLS certificates issued by Jordan Ministry of Digital Economy and Entrepreneurship (MODEE), dedicated VPN tunnel, and cryptographic SHA-256 HMAC payload signatures.
- **Failover Mechanism**:
  If `CertifiedCDDGateway` reports connection timeout (> 3 seconds) or 5xx error, the incident is flagged with `ESCALATION_FAILED_DIGITAL` and instantly surfaced on the Internal Operations Dashboard for manual operator telephone handoff to **911**.

### B. Healthcare Facility & Hospital Systems Adapter

- **Port Interface**: `IHospitalStatusGateway`
- **Implementations**:
  1. `MockHospitalStatusGateway`: Simulates static facility operating statuses.
  2. `FHIRHospitalAdapter`: Connects to modern hospital systems implementing HL7 FHIR (e.g. `HealthcareService`, `Location`).
  3. `DirectSyndicateScheduleAdapter`: Scrapes or ingests official daily spreadsheets/JSON published by the Jordan Pharmacists Association for 24/7 on-call pharmacies.
- **Failover Mechanism**:
  If live facility capacity updates fail, the system falls back to the local database's verified historical records, explicitly tagging the status as `"Unverified - Call to Confirm"` with verified direct telephone hotlines.

### C. Map, Geocoding & Routing Adapter

- **Port Interface**: `IGeoRoutingGateway`
- **Implementations**:
  1. `MapboxRoutingAdapter`: Primary engine for turn-by-turn road navigation and vector map tiles.
  2. `OpenStreetMapFallbackAdapter`: Autonomous self-hosted OSRM (Open Source Routing Machine) instance running within the private VPC to guarantee route calculations during external SaaS outages.
  3. `LocalHaversineMatrix`: In-memory mathematical fallback for rough proximity ranking when all routing APIs are unreachable.
- **Caching Strategy**:
  Vector tiles for Jordanian urban centers (Amman, Zarqa, Irbid, Aqaba) are cached at Cloudflare edge and within client apps (SQLite / MMKV) with 7-day TTLs.

### D. Push & SMS Notification Adapter

- **Port Interface**: `INotificationGateway`
- **Implementations**:
  1. `MockNotificationGateway`: Logs notification payloads to stdout/test fixtures.
  2. `FCM_APNs_Adapter`: Primary high-priority push service for native mobile clients. Configured with VoIP / Critical Alert entitlements where supported.
  3. `JordanSmsGatewayAdapter`: Connects to licensed Jordanian SMS aggregators (e.g. Zain Jordan, Orange Jordan API) using HTTPS REST with sender ID `MEDRESCUE`.
- **Failover Mechanism**:
  If push notification delivery is not acknowledged by client WebSocket within 45 seconds during an active emergency alert, an automated SMS fallback containing an emergency dispatch link is dispatched.

---

## 4. Fallback & Emergency Degradation Matrix

| External Dependency             | Failure Scenario                                                    | Automated Platform Fallback                                                                                        | Citizen / Responder Impact                                                           |
| :------------------------------ | :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **Jordan 911 / CDD Gateway**    | Network partition, API timeout, or uncertified staging environment. | App UI highlights prominent single-tap `tel:911` dialer; Internal Dashboard alerts dispatcher to place voice call. | Zero disruption to citizen's ability to summon emergency aid.                        |
| **Hospital Intake Systems**     | Hospital HIS offline or unverified bed capacity.                    | System displays facility as "Operating Hours Verified; Call Ahead for Emergency Intake" with direct phone link.    | Prevents patient from being directed to closed emergency ward based on stale data.   |
| **Mapbox / SaaS Tile Provider** | SaaS billing error or international CDN cut.                        | Client switches to cached offline vector tiles; routing falls back to self-hosted OSRM engine.                     | Minor visual degradation in map satellite imagery; routing remains fully functional. |
| **FCM / APNs Push Network**     | Cloud push delivery delay (> 60s).                                  | Background task worker triggers SMS fallback via Jordan telecom gateways.                                          | Responder receives alert via SMS if push notification fails.                         |
| **Jordan SMS Aggregator**       | Telco SMS queue congestion.                                         | Alert escalates to dispatcher telephone console; responder paged via secondary app notification sound.             | Responder alerted via multi-channel redundancy.                                      |
