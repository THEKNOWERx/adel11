# MED-RESCUE: System Architecture & Technical Design

## 1. Architectural Philosophy: The Modular Monolith

MED-RESCUE adopts a **Modular Monolith** architecture for its core backend services. 

### Why a Modular Monolith?
1. **Zero Microservice Network Latency**: In acute medical emergency navigation, sub-100 millisecond response times are vital. In-process function calls between modules eliminate inter-service network hops, serialization overhead, and distributed transaction failures.
2. **Simplified Operational Footprint**: Running a single deployable unit backed by PostgreSQL/PostGIS and Redis drastically reduces operational complexity, cloud infrastructure cost, and orchestration overhead.
3. **Strict Domain Isolation**: Each module is self-contained with explicit public interfaces, private models, and localized dependencies. Modules communicate via strongly typed internal service contracts or asynchronous internal event buses, preserving future microservice extraction capabilities if scaling demands dictate.

---

## 2. Container Diagram (C4 Level 2)

```mermaid
flowchart TD
    subgraph Clients["Client Layer (Apps)"]
        CitizenApp["Citizen Mobile App\n(React Native / Expo SDK 52)"]
        ResponderApp["Responder Mobile App\n(React Native / Expo SDK 52)"]
        AdminDashboard["Internal Operations Portal\n(Next.js App Router / Tailwind)"]
    end

    subgraph IngressLayer["Edge & Security Ingress"]
        Cloudflare["Cloudflare Edge / WAF / DDoS\n(TLS 1.3, Rate Limiting, Jordan Geo-IP)"]
        ALB["Application Load Balancer\n(Reverse Proxy, Path Routing)"]
    end

    subgraph BackendMonolith["Core Application Layer"]
        FastAPIApp["MED-RESCUE Core Backend\n(FastAPI / Python 3.12+ Modular Monolith)\n- REST API (Port 8000)\n- WebSocket Engine (WSS)\n- Background Task Worker"]
    end

    subgraph DataStorageLayer["Data & Persistence Layer (Private VPC)"]
        PostgresDB[("PostgreSQL 16 + PostGIS\n- Spatial Indexes (GiST)\n- Relational Core\n- Encrypted Storage (AES-256)")]
        RedisCache[("Redis 7 In-Memory Store\n- Ephemeral Geolocation (15m TTL)\n- Pub/Sub Channel Broker\n- Idempotency & Rate Limiting Locks")]
    end

    subgraph ExternalAdapters["Outbound Integration Adapters"]
        GovAdapter["CDD / 911 Gateway Adapter\n(Mock in Dev / mTLS in Prod)"]
        PushAdapter["Push & SMS Notification Adapter\n(FCM / APNs / Jordan Telecoms)"]
        TileAdapter["Map Vector Tile Adapter\n(Mapbox / OpenStreetMap)"]
    end

    CitizenApp -->|"HTTPS / REST & WSS"| Cloudflare
    ResponderApp -->|"HTTPS / REST & WSS"| Cloudflare
    AdminDashboard -->|"HTTPS / REST & WSS"| Cloudflare

    Cloudflare --> ALB
    ALB --> FastAPIApp

    FastAPIApp -->|"Async Queries (SQLAlchemy 2.0)"| PostgresDB
    FastAPIApp -->|"Pub/Sub, Caching & Distributed Locks"| RedisCache

    FastAPIApp -->|"Outbound REST / Webhooks"| GovAdapter
    FastAPIApp -->|"Push Notification Payloads"| PushAdapter
    FastAPIApp -->|"Geocoding & Tile Requests"| TileAdapter

    classDef client fill:#E0F2FE,stroke:#0284C7,stroke-width:2px,color:#0369A1;
    classDef edge fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#92400E;
    classDef backend fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;
    classDef storage fill:#DCFCE7,stroke:#16A34A,stroke-width:2px,color:#15803D;
    classDef adapter fill:#F1F5F9,stroke:#475569,stroke-width:1px,color:#334155;

    class CitizenApp,ResponderApp,AdminDashboard client;
    class Cloudflare,ALB edge;
    class FastAPIApp backend;
    class PostgresDB,RedisCache storage;
    class GovAdapter,PushAdapter,TileAdapter adapter;
```

---

## 3. Component Diagram: Backend Modular Monolith (C4 Level 3)

The FastAPI application is partitioned into 8 cohesive, loosely coupled internal modules:

```mermaid
flowchart TD
    subgraph APIGateway["FastAPI Core Routing & Middleware"]
        Router["API Router & Middleware\n(CORS, Correlation ID, Rate Limiter)"]
        WSHub["WebSocket Connection Hub\n(Client Registry, Heartbeat, Ticket Auth)"]
    end

    subgraph CoreModules["Modular Monolith Domain Modules"]
        AuthModule["1. Identity & Access Module (IAM)\n- JWT Issue / Refresh\n- Role-Based Access Control (RBAC)\n- Responder License Verification"]
        IncidentModule["2. Incident Management Module\n- Idempotent Incident Submission\n- Incident State Machine (FSM)\n- Severity Triage (Non-Diagnostic)"]
        LocationModule["3. Geospatial & Location Module\n- PostGIS Spatial Queries\n- Distance Matrix & Geofencing\n- Jordan Bounding Box Validator"]
        FacilityModule["4. Facilities Directory Module\n- Emergency Hospitals & Clinics\n- 24/7 Rotating Pharmacy Schedules\n- Operating Status & Direct Phone Verification"]
        ResponderModule["5. Responder Coordination Module\n- Responder On-Duty State\n- Proximity-Based Candidate Ranking\n- Acceptance / Rejection Tracking"]
        ContentModule["6. Medical Content & Triage Module\n- MoH-Approved First-Aid Guides\n- Offline Content Manifest & Versioning\n- Bilingual Arabic/English Assets"]
        NotifyModule["7. Notification & Real-Time Module\n- WebSocket Broadcast Channels\n- Push Notification Dispatch\n- Jordan SMS Gateway Fallback"]
        AuditModule["8. Audit, Telemetry & Compliance Module\n- Immutable State Change Audit Log\n- Jordan PDPL Data Purging Engine\n- Sanitized Operational Metrics"]
    end

    subgraph InfraConnectors["Data Access & Cache Layer"]
        DBLayer["SQLAlchemy 2.0 Async Session Factory"]
        CacheLayer["Redis Connection Pool & Pub/Sub Client"]
    end

    Router --> AuthModule
    Router --> IncidentModule
    Router --> FacilityModule
    Router --> ContentModule
    Router --> LocationModule

    WSHub --> NotifyModule
    IncidentModule --> LocationModule
    IncidentModule --> ResponderModule
    IncidentModule --> NotifyModule
    IncidentModule --> AuditModule

    ResponderModule --> NotifyModule
    ResponderModule --> AuditModule
    FacilityModule --> LocationModule

    AuthModule --> DBLayer
    IncidentModule --> DBLayer
    FacilityModule --> DBLayer
    AuditModule --> DBLayer
    LocationModule --> DBLayer

    NotifyModule --> CacheLayer
    IncidentModule --> CacheLayer
    AuthModule --> CacheLayer

    classDef routing fill:#F1F5F9,stroke:#475569,stroke-width:2px,color:#0F172A;
    classDef module fill:#E0F2FE,stroke:#0284C7,stroke-width:1.5px,color:#0369A1;
    classDef data fill:#DCFCE7,stroke:#16A34A,stroke-width:2px,color:#15803D;

    class Router,WSHub routing;
    class AuthModule,IncidentModule,LocationModule,FacilityModule,ResponderModule,ContentModule,NotifyModule,AuditModule module;
    class DBLayer,CacheLayer data;
```

---

## 4. Application Boundaries

### A. Citizen Mobile Application (`apps/citizen-mobile`)
- **Primary Goal**: Immediate emergency access, nearby facility routing, first-aid support.
- **Boundaries**:
  - Unauthenticated access permitted for all emergency lookups and 911 quick-dialing.
  - Optional account profile for non-urgent contacts or persistent medical emergency cards.
  - Can submit emergency incidents (idempotently).
  - Can receive real-time updates *only* for the incident session created on that device.
  - Cannot query other incidents or track responder coordinates outside active assigned dispatch.

### B. Responder Mobile Application (`apps/responder-mobile`)
- **Primary Goal**: Rapid alerting and navigation for accredited medical responders.
- **Boundaries**:
  - Mandatory authentication; accounts must possess `verified_responder` role certified by medical directors.
  - Can toggle duty status (`on_duty_available`, `responding`, `off_duty`).
  - Receives proximity alert notifications for incidents within configurable radii (e.g. 5–10 km).
  - Can accept or decline dispatch requests.
  - Cannot modify facility directories, edit medical content, or view administrative audit logs.

### C. Internal Operations Dashboard (`apps/admin-dashboard`)
- **Primary Goal**: Healthcare network visibility, facility verification, audit review.
- **Boundaries**:
  - Restrictive corporate IP allow-list and hardware-backed multi-factor authentication (MFA).
  - Roles: `dispatcher` (live monitoring & manual CDD telephone escalation), `medical_supervisor` (facility verification & clinical guide sign-off), and `system_admin`.
  - Full read/write audit logging on every administrative mutation.

---

## 5. Real-Time WebSocket Architecture

Real-time coordination between dispatchers, responders, and citizens utilizes WebSockets with a **Redis Pub/Sub** message backbone:

```
[ Client (Mobile / Web) ] 
       │  (1) HTTP GET /api/v1/auth/ws-ticket (Short-lived, single-use ticket)
       ▼
[ FastAPI Auth Module ]
       │  (2) Returns Ticket UUID (valid for 30 seconds)
       ▼
[ Client (Mobile / Web) ] 
       │  (3) WSS Connection: wss://api.med-rescue.jo/ws/v1?ticket=<UUID>
       ▼
[ FastAPI WebSocket Hub ]
       │  (4) Validates Ticket in Redis; extracts User ID & Role; registers connection
       ├── Subscribes to Redis Channels:
       │     - `user:{user_id}` (Direct alerts)
       │     - `incident:{incident_id}` (Active incident updates)
       │     - `governorate:{code}` (Regional broadcast for dispatchers)
       ▼
[ Redis 7 Pub/Sub Backbone ]
```

### Connection Resilience & Reconnection Handling
1. **Heartbeat Protocol**: Ping/pong frames every 25 seconds. If no pong arrives within 10 seconds, connection is terminated and flagged for reconnection.
2. **Exponential Backoff Reconnect**: Clients reconnect with jittered exponential backoff: `min(30s, (1.5 ^ attempt) + random_jitter(0, 2s))`.
3. **Replay Buffer & Sequence Numbers**: 
   - Every WebSocket event carries a monotonically increasing `sequence_id` per incident.
   - Upon reconnect, client sends: `{"action": "sync", "incident_id": "...", "last_received_seq": 4}`.
   - Redis retains recent incident event history in a 1-hour circular list (`LPUSH` / `LRANGE`), allowing the client to instantly catch up on missed state transitions.
4. **Channel Isolation**: Responders only receive alerts for incidents within their radius; citizens only receive status for their own incident session.

---

## 6. Incident Lifecycle State Machine

Every emergency incident progresses through a strict, auditable state machine with deterministic transitions and explicit terminal states:

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED: Citizen submits incident (Idempotent)
    
    SUBMITTED --> TRIAGED: Automated bounds check & severity tagged
    SUBMITTED --> REJECTED: Out-of-Jordan bounds or rate-limit violation
    
    TRIAGED --> SEARCHING_RESPONDERS: Candidate responders matched in PostGIS
    TRIAGED --> ESCALATED_TO_CDD: No nearby responders / high severity
    
    SEARCHING_RESPONDERS --> RESPONDER_ASSIGNED: Responder accepts proximity alert
    SEARCHING_RESPONDERS --> ESCALATED_TO_CDD: Timeout (no responder accepted within 90s)
    
    RESPONDER_ASSIGNED --> RESPONDER_EN_ROUTE: Responder acknowledges transit
    RESPONDER_ASSIGNED --> SEARCHING_RESPONDERS: Responder cancels / drops out
    
    RESPONDER_EN_ROUTE --> ON_SCENE: Responder confirms physical arrival
    
    ON_SCENE --> HANDOVER_TO_CDD: Official ambulance arrives on scene
    ON_SCENE --> RESOLVED: First aid concluded / resolved on scene
    
    HANDOVER_TO_CDD --> RESOLVED: Incident closed with clinical handover record
    
    SUBMITTED --> CANCELLED: Citizen cancels incident
    TRIAGED --> FALSE_ALARM: Dispatcher flags as accidental / non-emergency
    
    RESOLVED --> [*]
    CANCELLED --> [*]
    REJECTED --> [*]
    FALSE_ALARM --> [*]
```

### Idempotency & Fault Tolerance
1. **Idempotency Key**: Every incident submission must include an `Idempotency-Key` header (UUIDv4 generated on device).
2. **Distributed Lock in Redis**:
   - `SET incident:lock:{idempotency_key} "processing" NX EX 60`
   - If key exists, incoming duplicate request is blocked from creating a secondary incident record and receives the in-flight or completed incident representation.
3. **Explicit Failure States**:
   - If PostGIS proximity lookup fails, fallback query executes against regional governorate center defaults.
   - If notification push fails, incident is immediately routed to the dispatcher emergency telephone escalation dashboard.

---

## 7. Geospatial & Location Architecture

- **Projection**: WGS84 (`EPSG:4326`) for client/server coordinate exchange; PostGIS spatial calculations utilize geographic spheroid distance functions (`ST_Distance(geom::geography)`).
- **Spatial Indexing**: All geometry columns (`Point`) have an explicit `USING GIST` index.
- **Jordan Geographic Fence**:
  - Latitudes: `29.18` to `33.38` N
  - Longitudes: `34.95` to `39.30` E
  - Coordinates outside this bounding polygon are rejected with structured error code `OUT_OF_BOUNDS`.
- **Ephemeral Telemetry**: Real-time responder coordinates are pushed to Redis Geo structures (`GEOADD responders:active <lng> <lat> <responder_id>`) with an automatic 300-second TTL expiry.

---

## 8. Deployment Diagram

```mermaid
flowchart TD
    subgraph InternetClients["Public Internet (Jordan & Roaming)"]
        MobileUsers["iOS / Android Mobile Devices"]
        WebUsers["Web Administrative Users"]
    end

    subgraph CloudflareNetwork["Edge Security & CDN (Amman PoP)"]
        CF["Cloudflare Enterprise\n- WAF & DDoS Shield\n- SSL / TLS 1.3 Termination\n- Static Vector Tile & First-Aid CDN Caching"]
    end

    subgraph CloudVPC["Production VPC (Jordan Sovereign Cloud / AWS me-central-1)"]
        subgraph PublicSubnet["Public DMZ Subnet"]
            ALB["Application Load Balancer (Dual-AZ)"]
        end

        subgraph PrivateAppSubnet["Private Application Subnet"]
            API1["FastAPI Monolith Container (Pod 1)"]
            API2["FastAPI Monolith Container (Pod 2)"]
            Worker["FastAPI Async Worker (Telemetry / Cleanup)"]
        end

        subgraph PrivateDataSubnet["Private Isolated Data Subnet"]
            PGPrimary[("PostgreSQL 16 Primary\n(PostGIS / Multi-AZ)")]
            PGStandby[("PostgreSQL 16 Standby\n(Streaming Replication)")]
            RedisPrimary[("Redis 7 Primary\n(In-Memory / AOF)")]
            RedisReplica[("Redis 7 Read Replica")]
        end
    end

    MobileUsers --> CF
    WebUsers --> CF
    CF --> ALB
    ALB --> API1
    ALB --> API2
    ALB --> Worker

    API1 --> PGPrimary
    API2 --> PGPrimary
    API1 --> RedisPrimary
    API2 --> RedisPrimary

    API1 -.->|"Read Replicas"| PGStandby
    API2 -.->|"Read Replicas"| RedisReplica

    PGPrimary -.->|"Async Replication"| PGStandby
    RedisPrimary -.->|"Async Replication"| RedisReplica

    classDef edge fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#92400E;
    classDef app fill:#006699,stroke:#003B64,stroke-width:2px,color:#fff;
    classDef data fill:#DCFCE7,stroke:#16A34A,stroke-width:2px,color:#15803D;

    class CF edge;
    class API1,API2,Worker app;
    class PGPrimary,PGStandby,RedisPrimary,RedisReplica data;
```

---

## 9. Comprehensive Architectural Review

### A. Security Weaknesses & Mitigations
- **Weakness**: Real-time WebSocket connection flood could exhaust server file descriptors.
  - *Mitigation*: Rate-limit WebSocket handshake requests at Cloudflare; enforce single-use, 30-second ticket validation in Redis before establishing socket.
- **Weakness**: Malicious actor spoofing emergency incidents to tie up volunteer responders.
  - *Mitigation*: Device fingerprinting, rate limiting per IP/device, phone number OTP verification for incident escalation, and manual dispatcher verification gate before secondary alerts.

### B. Single Points of Failure (SPOF) & Mitigations
- **SPOF**: Primary PostgreSQL database failure.
  - *Mitigation*: Multi-AZ deployment with automated failover to standby replica within 30 seconds; connection pooling using PgBouncer/SQLAlchemy with pool pre-ping.
- **SPOF**: Redis Cache failure halting active WebSocket pub/sub.
  - *Mitigation*: Redis Sentinel / Managed Redis cluster with automatic failover; HTTP fallback polling endpoint (`GET /api/v1/incidents/{id}/updates?since=seq`) for mobile clients when WebSockets disconnect.

### C. Data Privacy Risks (Jordan PDPL Compliance)
- **Risk**: Citizen location trails intercepted or subpoenaed, revealing movement patterns.
  - *Mitigation*: Strict ephemeral location policy. Citizen coordinates are never stored in permanent SQL tables; coordinates exist only in Redis RAM for active incident duration and are automatically wiped upon incident resolution.

### D. Operational Complexity & Mitigations
- **Complexity**: Polyglot monorepo with multiple mobile apps and Python backend.
  - *Mitigation*: Centralized CI workflows, standardized Docker compose for local parity, unified environment templates, and strict linting/typing automation (Ruff, Mypy, Prettier, TypeScript strict).

### E. Scalability Limitations & Mitigations
- **Limitation**: PostGIS spatial calculations on massive coordinate updates could increase CPU load.
  - *Mitigation*: Two-tier location model: High-frequency live responder movements stay strictly in Redis Geo structures; PostGIS is queried only during incident candidate matching and static facility discovery.
