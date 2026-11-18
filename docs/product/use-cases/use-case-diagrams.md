# MED-RESCUE: Use Case Model & Diagrams

This document models the interactions between the 7 system actors and the MED-RESCUE platform capabilities using Mermaid diagrams.

---

## 1. High-Level Use Case Ecosystem

```mermaid
flowchart TD
    subgraph PublicActors["Public Actors"]
        Citizen["Citizen / Resident\n(المواطن / المقيم)"]
    end

    subgraph FieldActors["Accredited Field Actors"]
        Responder["Verified Responder\n(المسعف المعتمد)"]
    end

    subgraph OperationsActors["Internal Operations Actors"]
        Dispatcher["Dispatcher\n(مشرف العمليات)"]
        FacilityAdmin["Facility Administrator\n(مدير المنشأة)"]
        Reviewer["Medical Content Reviewer\n(المراجع الطبي)"]
    end

    subgraph GovernanceActors["Governance & Technical Actors"]
        SysAdmin["System Administrator\n(مدير النظام التقني)"]
        SuperAdmin["Super Administrator\n(المشرف العام)"]
    end

    subgraph SystemBoundary["MED-RESCUE Platform Capabilities"]
        %% Citizen Use Cases
        UC_Call911["UC-01: Instant 911 Direct Call"]
        UC_FindFacility["UC-02: Find Nearby Emergency Facility"]
        UC_ReadFirstAid["UC-03: View Offline First-Aid Protocol"]
        UC_RequestHelp["UC-04: Submit Emergency Assistance Request"]
        UC_TrackHelp["UC-05: Track Assigned Responder Live"]
        
        %% Responder Use Cases
        UC_ToggleDuty["UC-06: Toggle On-Duty Availability"]
        UC_ReceiveAlert["UC-07: Receive Proximity Emergency Alert"]
        UC_AcceptIncident["UC-08: Accept / Reject Incident Response"]
        UC_NavigateVictim["UC-09: Navigate to Victim Location"]
        UC_HandoverCDD["UC-10: Complete CDD Handover & Report"]

        %% Dispatcher Use Cases
        UC_MonitorQueue["UC-11: Monitor Governorate Incident Queue"]
        UC_EscalateCDD["UC-12: Protocolized Telephone Escalation to 911"]
        UC_ManageAlerts["UC-13: Broadcast Regional Safety Advisories"]

        %% Facility Admin Use Cases
        UC_UpdateStatus["UC-14: Update Emergency Room Intake Status"]
        UC_ManagePharmacy["UC-15: Publish On-Call Pharmacy Schedule"]

        %% Content Reviewer Use Cases
        UC_ApproveContent["UC-16: Sign-off Medical First-Aid Protocol"]

        %% SysAdmin & SuperAdmin Use Cases
        UC_ManageInfra["UC-17: Monitor Infrastructure & Spatial Latency"]
        UC_ManageAdapters["UC-18: Configure Integration Boundary Adapters"]
        UC_KillSwitch["UC-19: Engage Emergency Dispatch Kill-Switch"]
        UC_AuditCompliance["UC-20: Review Statutory PDPL Audit Logs"]
    end

    Citizen --> UC_Call911
    Citizen --> UC_FindFacility
    Citizen --> UC_ReadFirstAid
    Citizen --> UC_RequestHelp
    Citizen --> UC_TrackHelp

    Responder --> UC_ToggleDuty
    Responder --> UC_ReceiveAlert
    Responder --> UC_AcceptIncident
    Responder --> UC_NavigateVictim
    Responder --> UC_HandoverCDD

    Dispatcher --> UC_MonitorQueue
    Dispatcher --> UC_EscalateCDD
    Dispatcher --> UC_ManageAlerts

    FacilityAdmin --> UC_UpdateStatus
    FacilityAdmin --> UC_ManagePharmacy

    Reviewer --> UC_ApproveContent

    SysAdmin --> UC_ManageInfra
    SysAdmin --> UC_ManageAdapters

    SuperAdmin --> UC_KillSwitch
    SuperAdmin --> UC_AuditCompliance

    classDef public fill:#E0F2FE,stroke:#0284C7,stroke-width:2px,color:#0369A1;
    classDef responder fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#92400E;
    classDef ops fill:#DCFCE7,stroke:#16A34A,stroke-width:2px,color:#15803D;
    classDef gov fill:#F1F5F9,stroke:#475569,stroke-width:2px,color:#0F172A;
    classDef uc fill:#FFFFFF,stroke:#64748B,stroke-width:1px,color:#0F172A;

    class Citizen public;
    class Responder responder;
    class Dispatcher,FacilityAdmin,Reviewer ops;
    class SysAdmin,SuperAdmin gov;
    class UC_Call911,UC_FindFacility,UC_ReadFirstAid,UC_RequestHelp,UC_TrackHelp,UC_ToggleDuty,UC_ReceiveAlert,UC_AcceptIncident,UC_NavigateVictim,UC_HandoverCDD,UC_MonitorQueue,UC_EscalateCDD,UC_ManageAlerts,UC_UpdateStatus,UC_ManagePharmacy,UC_ApproveContent,UC_ManageInfra,UC_ManageAdapters,UC_KillSwitch,UC_AuditCompliance uc;
```

---

## 2. Emergency Incident Response Use Case Subsystem

```mermaid
flowchart LR
    subgraph CitizenSide["Citizen Interactions (Unauthenticated / App)"]
        C_Trigger["Initiate Request"]
        C_VerifyBounds["Automated Jordan Bounds Check"]
        C_Wait["View Status & 911 Dial"]
    end

    subgraph PlatformEngine["Platform Coordination Engine"]
        Engine_Idempotency["Validate Idempotency Key"]
        Engine_GeoSearch["PostGIS 5km Candidate Match"]
        Engine_FSM["Transition Incident FSM"]
        Engine_Notify["WebSocket & Push Hub"]
    end

    subgraph ResponderSide["Responder Interactions (Accredited App)"]
        R_Receive["Receive VoIP Alert"]
        R_Accept["Accept Request"]
        R_Transit["Stream Transit Telemetry"]
        R_Arrival["Confirm Physical Arrival"]
        R_Handover["Handover to CDD Ambulance"]
    end

    subgraph DispatcherSide["Dispatcher Operations (Console)"]
        D_Audit["Monitor Timeout Queue"]
        D_Call911["Execute 911 Telephone Escalation"]
    end

    C_Trigger --> Engine_Idempotency
    Engine_Idempotency --> C_VerifyBounds
    C_VerifyBounds --> Engine_GeoSearch
    Engine_GeoSearch --> Engine_Notify
    Engine_Notify --> R_Receive

    R_Receive -->|Accept| R_Accept
    R_Accept --> Engine_FSM
    Engine_FSM --> C_Wait
    
    R_Accept --> R_Transit
    R_Transit --> Engine_Notify
    Engine_Notify --> C_Wait

    R_Transit --> R_Arrival
    R_Arrival --> R_Handover
    R_Handover --> Engine_FSM

    Engine_GeoSearch -.->|No response > 90s| D_Audit
    D_Audit --> D_Call911

    classDef citizen fill:#E0F2FE,stroke:#0284C7,stroke-width:2px;
    classDef engine fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;
    classDef responder fill:#FEF3C7,stroke:#D97706,stroke-width:2px;
    classDef dispatcher fill:#DCFCE7,stroke:#16A34A,stroke-width:2px;

    class C_Trigger,C_VerifyBounds,C_Wait citizen;
    class Engine_Idempotency,Engine_GeoSearch,Engine_FSM,Engine_Notify engine;
    class R_Receive,R_Accept,R_Transit,R_Arrival,R_Handover responder;
    class D_Audit,D_Call911 dispatcher;
```

---

## 3. Healthcare Facility & Pharmacy Administration Subsystem

```mermaid
flowchart TD
    FacilityAdmin["Facility Administrator\n(Hospital / Pharmacy Rep)"]

    subgraph VerificationGate["Verification & Identity Boundary"]
        Gate["Official Syndicate / MoH Authorization Gate"]
    end

    subgraph FacilityUseCases["Facility Management Capabilities"]
        UC_Capacity["Update Emergency Room Intake Capacity\n(Normal / Critical Divert)"]
        UC_Phones["Verify Emergency Desk Hotline Phone Numbers"]
        UC_PharmaShifts["Submit Daily Rotating On-Call Shift"]
    end

    subgraph CoreDirectory["Authoritative Directory Service"]
        Sync["PostgreSQL Facility Store\n(Spatial GiST Index)"]
        Bundle["Generate Compressed Offline Bundle\n(Daily ETag Manifest)"]
        CDN["Distribute via Cloudflare CDN"]
    end

    FacilityAdmin --> Gate
    Gate --> UC_Capacity
    Gate --> UC_Phones
    Gate --> UC_PharmaShifts

    UC_Capacity --> Sync
    UC_Phones --> Sync
    UC_PharmaShifts --> Sync

    Sync --> Bundle
    Bundle --> CDN
    CDN -->|"Offline Sync"| CitizenMobile["Citizen Mobile App"]

    classDef admin fill:#F8FAFC,stroke:#334155,stroke-width:2px;
    classDef gate fill:#FEF3C7,stroke:#D97706,stroke-width:2px;
    classDef uc fill:#E0F2FE,stroke:#0284C7,stroke-width:1px;
    classDef core fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;

    class FacilityAdmin admin;
    class Gate gate;
    class UC_Capacity,UC_Phones,UC_PharmaShifts uc;
    class Sync,Bundle,CDN,CitizenMobile core;
```
