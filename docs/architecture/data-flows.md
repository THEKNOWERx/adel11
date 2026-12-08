# MED-RESCUE: End-to-End Data Flows

This document details the critical data flows across MED-RESCUE, including sequence diagrams, caching boundaries, and privacy enforcement checkpoints.

---

## 1. Flow 1: Emergency Incident Submission & Idempotent Processing

When a citizen initiates an emergency assistance request, the system processes it idempotently and executes proximity searches against candidate responders without blocking the client.

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Citizen Mobile Client
    participant WAF as Cloudflare / ALB
    participant API as FastAPI Incident Module
    participant Redis as Redis 7 (Lock & Cache)
    participant DB as PostgreSQL + PostGIS
    participant Dispatch as Dispatcher Dashboard

    Citizen->>WAF: POST /api/v1/incidents<br/>(Idempotency-Key: UUID, Lat, Lng, Severity, Category)
    WAF->>API: Route Request (TLS 1.3)

    API->>API: Validate Jordan Bounding Box & Phone Schema

    API->>Redis: SET incident:lock:{Idempotency-Key} NX EX 60
    alt Duplicate Request (Lock exists)
        Redis-->>API: Key already exists
        API->>DB: Fetch existing incident by Idempotency-Key
        DB-->>API: Return existing incident record
        API-->>Citizen: Return 200 OK (Existing Incident Details)
    else Unique Request (Lock acquired)
        Redis-->>API: Lock OK
        API->>DB: INSERT into incidents (Status: SUBMITTED)<br/>Record audit entry (Correlation-ID)
        DB-->>API: Incident ID created (e.g. INC-5021)

        API->>Redis: GEOADD incidents:active {lng} {lat} {INC-5021} (TTL 15m)
        API->>Redis: PUBLISH governorate:Amman {event: "INCIDENT_NEW", id: INC-5021}

        API-->>Citizen: Return 201 Created (INC-5021, Status: SUBMITTED)

        Redis-->>Dispatch: WebSocket Push (New Incident Alert on Map)
    end
```

---

## 2. Flow 2: Geospatial Proximity Matching & Responder Notification

Once an incident is submitted, the system asynchronously identifies the nearest available accredited responders and dispatches high-priority push notifications and WebSocket alerts.

```mermaid
sequenceDiagram
    autonumber
    participant Worker as Background Task Worker
    participant Redis as Redis (Active Responders)
    participant DB as PostgreSQL (Responder Profiles)
    participant Push as FCM / APNs Push Adapter
    actor Responder as Accredited Responder App

    Worker->>Redis: GEORADIUS responders:active {lng} {lat} 5km WITHDIST
    Redis-->>Worker: List of Responder IDs within 5km

    Worker->>DB: SELECT profiles WHERE id IN (responder_ids) AND on_duty = true
    DB-->>Worker: Filtered candidate profiles (Paramedics / Doctors)

    loop For each candidate responder (Ranked by proximity)
        Worker->>Redis: PUBLISH user:{responder_id} {event: "PROXIMITY_ALERT", incident_id: INC-5021}
        Worker->>Push: Send High-Priority VoIP/Data Notification (Bypasses silent mode)
        Push-->>Responder: Deliver Native Alert Notification
    end

    Note over Responder: Responder opens alert & reviews triage distance

    Responder->>Worker: POST /api/v1/incidents/INC-5021/accept (Bearer Token)
    Worker->>DB: UPDATE incidents SET status = 'RESPONDER_ASSIGNED', responder_id = R-101
    Worker->>Redis: PUBLISH incident:INC-5021 {status: "RESPONDER_ASSIGNED", responder: R-101}
    Worker-->>Responder: Return 200 OK (Incident Coordinates & Navigation Route)
```

---

## 3. Flow 3: Real-Time Telemetry & WebSocket Reconnection

Responders stream transient coordinate telemetry during transit. Clients recover smoothly from network drops via sequence playback.

```mermaid
sequenceDiagram
    autonumber
    actor Responder as Responder Mobile
    participant WSHub as FastAPI WebSocket Hub
    participant Redis as Redis Pub/Sub & History
    actor Citizen as Citizen Mobile

    Responder->>WSHub: WS Frame: {"action": "telemetry", "seq": 10, "lat": 31.95, "lng": 35.91}
    WSHub->>Redis: GEOADD responders:active 35.91 31.95 R-101
    WSHub->>Redis: LPUSH incident:INC-5021:events {seq: 10, lat: 31.95, lng: 35.91}
    WSHub->>Redis: PUBLISH incident:INC-5021 {seq: 10, lat: 31.95, lng: 35.91}

    Redis-->>Citizen: Push coordinate update to Citizen Map UI

    Note over Citizen: Network drop occurs (e.g. 4G to 3G handoff)
    Citizen-xWSHub: Connection Lost

    Note over Citizen: Client re-establishes WSS with exponential backoff
    Citizen->>WSHub: WSS Connect?ticket=T-998
    WSHub-->>Citizen: 101 Switching Protocols (Reconnected)

    Citizen->>WSHub: {"action": "sync", "incident_id": "INC-5021", "last_received_seq": 9}
    WSHub->>Redis: LRANGE incident:INC-5021:events (Fetch events > seq 9)
    Redis-->>WSHub: Return missed frames [seq: 10]
    WSHub-->>Citizen: Replay missed frames (Citizen map catches up instantly)
```

---

## 4. Flow 4: Offline-First Facility Directory & First-Aid Content Sync

Non-sensitive static data (hospital directories, 24/7 on-call pharmacy listings, MoH-certified first-aid guides) is cached locally on devices for resilient offline access.

```mermaid
sequenceDiagram
    autonumber
    actor Mobile as Mobile Client (Citizen or Responder)
    participant CDN as Cloudflare Edge Cache
    participant API as FastAPI Content Module
    participant LocalDB as Local Device Storage (AsyncStorage / SQLite)

    Mobile->>CDN: GET /api/v1/content/manifest (If-None-Match: "etag-v1.4")
    alt Manifest Unchanged
        CDN-->>Mobile: 304 Not Modified
        Note over Mobile: Client continues using local cached database
    else New Protocol or Facility Version Available
        CDN->>API: Forward Cache Miss
        API-->>CDN: Return New Manifest (Bundle Hash: "etag-v1.5", URL)
        CDN-->>Mobile: 200 OK (New Manifest JSON)

        Mobile->>CDN: GET /api/v1/content/bundles/medical-v1.5.json
        CDN-->>Mobile: Downloaded Compressed Bundle
        Mobile->>LocalDB: Atomically swap local first-aid guides & facility tables
        Note over Mobile: Offline database updated with zero service interruption
    end
```

---

## 5. Flow 5: Authentication, Session Refresh & Role Verification

MED-RESCUE uses short-lived stateless JWT access tokens and long-lived revocable refresh tokens managed in Redis:

```mermaid
sequenceDiagram
    autonumber
    actor User as User Client (Mobile or Admin)
    participant API as FastAPI Auth Module
    participant Redis as Redis (Token Blacklist & Sessions)
    participant DB as PostgreSQL (User & Credential Store)

    User->>API: POST /api/v1/auth/login (Phone/Email + Password/OTP)
    API->>DB: Verify user credentials & fetch roles
    DB-->>API: User verified (Roles: [verified_responder])

    API->>API: Generate Access Token (JWT, 15m expiry, RS256 signed)
    API->>API: Generate Refresh Token (UUIDv4, 30d expiry)
    API->>Redis: SET session:{refresh_token} {user_id, roles} EX 2592000

    API-->>User: Return 200 OK (Access Token, Refresh Token, User Profile)

    Note over User: Access Token expires after 15 minutes

    User->>API: POST /api/v1/auth/refresh (RefreshToken: UUIDv4)
    API->>Redis: GET session:{refresh_token}
    alt Refresh Token Revoked or Expired
        Redis-->>API: Key not found / Blacklisted
        API-->>User: 401 Unauthorized (Session Expired, Re-login Required)
    else Refresh Token Valid
        Redis-->>API: Valid session data
        API->>API: Generate new Access Token (15m expiry)
        API-->>User: 200 OK (New Access Token)
    end
```

---

## 6. Flow 6: Incident Resolution & Telemetry Purge (Jordan PDPL Compliance)

To satisfy the **Jordan Personal Data Protection Law (PDPL)**, live location trails must not persist permanently in the database.

```mermaid
sequenceDiagram
    autonumber
    actor Responder as Accredited Responder
    participant API as FastAPI Incident Module
    participant Redis as Redis Store
    participant DB as PostgreSQL Store
    participant Audit as Immutable Audit Log

    Responder->>API: POST /api/v1/incidents/INC-5021/resolve<br/>(Outcome: "Handed over to Civil Defense Ambulance 104")

    API->>DB: UPDATE incidents SET status = 'RESOLVED', resolved_at = NOW()<br/>Store non-sensitive clinical handover notes

    API->>Audit: APPEND immutable audit record:<br/>{incident_id: INC-5021, actor: R-101, action: "RESOLVE", timestamp: NOW()}

    Note over API,Redis: PRIVACY ENFORCEMENT (Data Minimization)
    API->>Redis: DEL incident:INC-5021:events (Purge coordinate trace)
    API->>Redis: ZREM incidents:active INC-5021

    API->>Redis: PUBLISH incident:INC-5021 {status: "RESOLVED", message: "Incident concluded"}

    API-->>Responder: Return 200 OK (Incident Closed)
```

---

## 7. Data Classification & Cryptographic Standards

| Category                            | Storage Medium           | Encryption at Rest        | Encryption in Transit | Retention Policy                                                                  |
| :---------------------------------- | :----------------------- | :------------------------ | :-------------------- | :-------------------------------------------------------------------------------- |
| **Citizen Live GPS Coordinates**    | Redis RAM only           | Encrypted In-Memory       | TLS 1.3               | Ephemeral (Auto-purged upon incident completion; max 15m TTL).                    |
| **Incident Medical Categorization** | PostgreSQL               | AES-256 (TDE)             | TLS 1.3               | Retained for statutory audit compliance under Jordan Health Authority guidelines. |
| **User Authentication Credentials** | PostgreSQL               | Argon2id password hashing | TLS 1.3               | Retained until account deletion request.                                          |
| **Facility Directory (Public)**     | PostgreSQL & CDN         | Standard Disk Encryption  | TLS 1.3               | Permanent; refreshed daily via official syndication feeds.                        |
| **Administrative Audit Logs**       | PostgreSQL (Append-only) | AES-256                   | TLS 1.3               | Immutable; 7-year regulatory retention period.                                    |
