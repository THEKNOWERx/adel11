# MED-RESCUE: System Context

## 1. System Vision & Context

**MED-RESCUE** is a specialized, mobile-first healthcare navigation and emergency response coordination platform designed specifically for the **Hashemite Kingdom of Jordan**. The system bridges the critical time gap between an acute medical event and the arrival of official emergency medical services (Civil Defense Directorate / CDD) by providing:

1. Rapid, non-diagnostic geolocation navigation to nearest accredited emergency facilities, trauma centers, and 24/7 pharmacies.
2. Verified proximity alerts for certified medical responders (paramedics, physicians, and certified Red Crescent volunteers) to initiate life support before secondary transport arrives.
3. Centralized operational awareness for healthcare administrators and dispatch supervisors across all 12 Jordanian Governorates.

---

## 2. User Personas & Actors

| Actor                               | Description                                                                              | Primary Interactions                                                                              | Trust Level                                                                                         |
| :---------------------------------- | :--------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------- |
| **Citizen / Resident**              | Any individual within Jordan seeking emergency care navigation or first-aid assistance.  | Emergency facility search, 911 quick-dial, non-diagnostic triage guidance, incident submission.   | Untrusted client (Guest or registered user; emergency flows must never be gated).                   |
| **Accredited Responder**            | Licensed healthcare professional, certified paramedic, or vetted Red Crescent volunteer. | Availability toggling, proximity incident alerts, navigation to victim, arrival status reporting. | Semi-trusted client (Requires verified credentials via Jordan Medical Association or MoH registry). |
| **Medical Supervisor & Dispatcher** | Clinical coordinator monitoring regional health infrastructure and incident queues.      | Incident verification, escalation to CDD/911, facility bed capacity updates, responder audit.     | High-trust internal user (Hardware MFA, IP-restricted internal dashboard).                          |
| **System Administrator**            | Platform DevOps and security engineers.                                                  | Platform configuration, audit review, security policy updates, integration adapter configuration. | Privileged internal operator (Strict least-privilege, hardware key authentication).                 |

---

## 3. External System Ecosystem (Zero-Trust Boundaries)

All external systems are treated as **unconnected by default** until formal authorization and secure adapters are configured:

1. **Jordan Civil Defense Directorate (CDD / 911)**: National emergency call center and primary ambulance dispatch. MED-RESCUE operates as an auxiliary navigation channel and provides manual/automated escalation only when authorized.
2. **Healthcare Facilities & Emergency Departments**: Public (Ministry of Health), Royal Medical Services (RMS), university hospitals, and private hospitals.
3. **24/7 On-Call Community Pharmacies**: Jordan Pharmacists Association syndication for daily rotating night-shift pharmacies.
4. **Mapping & Spatial Routing Providers**: Mapbox, OpenStreetMap (OSM), or Google Maps for base tiles, address geocoding, and road network routing.
5. **Telecom & Push Notification Gateways**: Firebase Cloud Messaging (FCM), Apple Push Notification service (APNs), and local Jordanian SMS gateways (Zain, Orange, Umniah) for critical offline/fallback alerts.

---

## 4. System Context Diagram

```mermaid
flowchart TD
    subgraph Users["Human Actors in Jordan"]
        Citizen["Citizen / Resident\n(Unauthenticated Guest or Registered)"]
        Responder["Accredited First Responder\n(Paramedic / Certified Volunteer)"]
        Supervisor["Medical Supervisor / Dispatcher\n(Clinical Operations)"]
        Admin["System Administrator\n(DevOps & Governance)"]
    end

    subgraph PlatformBoundary["MED-RESCUE System Boundary"]
        MedRescueSystem["MED-RESCUE Core Platform\n(Mobile Apps, Web Portal & Modular Monolith API)"]
    end

    subgraph ExternalSystems["External Systems (Zero-Trust Adapters)"]
        CDD["Jordan Civil Defense (911)\n(Emergency Operations Center)"]
        Hospitals["Hospitals & Health Centers\n(MoH, RMS, Private)"]
        Pharmacies["24/7 On-Call Pharmacies\n(Jordan Pharmacists Syndicate)"]
        MapProvider["Mapping & Routing Engines\n(Vector Tiles & Geocoding)"]
        PushProvider["Push & SMS Gateways\n(FCM, APNs, Jordan Telecoms)"]
    end

    Citizen -->|"Accesses emergency navigation,\nviews first aid, submits incidents"| MedRescueSystem
    Responder -->|"Receives proximity alerts,\nreports arrival status"| MedRescueSystem
    Supervisor -->|"Monitors incident queues,\naudits facilities & responders"| MedRescueSystem
    Admin -->|"Manages configurations,\nreviews compliance logs"| MedRescueSystem

    MedRescueSystem -.->|"Escalates critical incidents\n(Authorized mTLS gateway only)"| CDD
    MedRescueSystem -.->|"Syncs operating hours\n& emergency intake status"| Hospitals
    MedRescueSystem -.->|"Queries rotating on-call\npharmacy schedules"| Pharmacies
    MedRescueSystem -.->|"Fetches map vector tiles\n& road routing vectors"| MapProvider
    MedRescueSystem -.->|"Dispatches high-priority push\n& SMS alerts to responders"| PushProvider

    classDef core fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;
    classDef actor fill:#F8FAFC,stroke:#334155,stroke-width:2px,color:#0F172A;
    classDef ext fill:#F1F5F9,stroke:#64748B,stroke-width:1px,stroke-dasharray: 5 5,color:#334155;

    class MedRescueSystem core;
    class Citizen,Responder,Supervisor,Admin actor;
    class CDD,Hospitals,Pharmacies,MapProvider,PushProvider ext;
```

---

## 5. Trust Boundaries & Security Perimeters

1. **Public Edge Boundary (Internet to Cloudflare / WAF)**:
   - All inbound traffic terminates TLS 1.3 at Cloudflare edge.
   - DDoS mitigation, rate-limiting (stricter on unauthenticated incident endpoints), and Jordanian geo-fencing policies.
2. **Application Boundary (Clients to Backend API)**:
   - Stateless JWT authentication for clients; session tokens stored securely on devices (Keychain / Keystore).
   - WebSocket connections authenticated via short-lived handshake ticket.
3. **Data Boundary (Backend to Persistent Storage)**:
   - Isolated private virtual network (VPC). No database or cache ports are exposed to the public Internet.
   - PostgreSQL and Redis require authenticated, TLS-encrypted connections.
4. **External Integration Boundary (Backend to Third-Party Services)**:
   - Strict adapter barrier. If an external service is unavailable or uncertified, the platform falls back to offline, cached, or manual telephone dispatch without degrading core navigation.
