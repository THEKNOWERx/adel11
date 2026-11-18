# MED-RESCUE: Consolidated Architecture Decisions (ADR Log)

This document records the foundational architectural decisions governing the MED-RESCUE system topology, data design, communication protocols, and safety mechanisms.

---

## Index of Decisions

- [ADR-0101: Modular Monolith vs Distributed Microservices](#adr-0101-modular-monolith-vs-distributed-microservices)
- [ADR-0102: PostgreSQL + PostGIS as Primary Geospatial Engine](#adr-0102-postgresql--postgis-as-primary-geospatial-engine)
- [ADR-0103: WebSockets with Redis Pub/Sub for Real-Time Dispatch](#adr-0103-websockets-with-redis-pubsub-for-real-time-dispatch)
- [ADR-0104: Idempotent Incident Submission with Distributed Locks](#adr-0104-idempotent-incident-submission-with-distributed-locks)
- [ADR-0105: Stateless JWT + Revocable Redis Refresh Tokens & RBAC](#adr-0105-stateless-jwt--revocable-redis-refresh-tokens--rbac)
- [ADR-0106: Offline-First Strategy for Facilities & First-Aid Content](#adr-0106-offline-first-strategy-for-facilities--first-aid-content)
- [ADR-0107: Hexagonal Port-and-Adapter Isolation for External Services](#adr-0107-hexagonal-port-and-adapter-isolation-for-external-services)
- [ADR-0108: Ephemeral Geolocation Telemetry for Jordan PDPL Compliance](#adr-0108-ephemeral-geolocation-telemetry-for-jordan-pdpl-compliance)

---

### ADR-0101: Modular Monolith vs Distributed Microservices

- **Status**: Accepted
- **Context**:
  In acute medical emergencies, sub-100 millisecond response times are essential. A microservices architecture introduces network serialization overhead, cross-service failure modes, complex distributed transaction handling (sagas), and high DevOps overhead for a platform in its foundational phase.
- **Decision**:
  Implement the backend as a **Modular Monolith** using FastAPI (Python 3.12+). Enforce strict internal module boundaries (Auth, Incident, Location, Facilities, Responders, Content, Notifications, Audit) with zero cross-module circular imports.
- **Consequences**:
  - *Positive*: Ultra-low latency in-process calls; atomic ACID transactions where required; simplified deployment (single container).
  - *Mitigated Risk*: Clean domain partitioning ensures modules can be carved out into independent microservices in the future if regional traffic demands warrant it.

---

### ADR-0102: PostgreSQL + PostGIS as Primary Geospatial Engine

- **Status**: Accepted
- **Context**:
  Emergency healthcare navigation requires high-precision distance queries across urban and rural Jordanian road networks (EPSG:4326), bounding box validation, and rapid proximity candidate ranking.
- **Decision**:
  Adopt **PostgreSQL 16 with PostGIS** as the authoritative persistence and geospatial engine. Mandate GiST spatial indexes on all geometry fields and standard `ST_DWithin` queries.
- **Consequences**:
  - *Positive*: Robust enterprise-grade spatial indexing; transactional integrity; rich GIS function library (GeoAlchemy2 / Shapely support).
  - *Negative*: Higher memory requirement than plain PostgreSQL; mitigated by deploying on dedicated instances with adequate RAM for spatial index caching.

---

### ADR-0103: WebSockets with Redis Pub/Sub for Real-Time Dispatch

- **Status**: Accepted
- **Context**:
  Incident state transitions (e.g. responder acceptance, arrival confirmation) must reflect instantly across citizen and dispatcher applications. Polling introduces unnecessary latency and database load.
- **Decision**:
  Deploy a **WebSocket (WSS) engine** backed by a **Redis 7 Pub/Sub** message broker. Use short-lived, single-use ticket authentication for initial connection handshake. Implement heartbeat ping/pongs, client exponential backoff reconnection, and an event sequence replay buffer.
- **Consequences**:
  - *Positive*: Real-time sub-50ms message distribution; horizontal scalability across multiple FastAPI pods via Redis channels.
  - *Negative*: Requires stateful connection management; mitigated by Redis ticket validation and fallback HTTP polling if WebSockets fail.

---

### ADR-0104: Idempotent Incident Submission with Distributed Locks

- **Status**: Accepted
- **Context**:
  During acute panic or degraded mobile connectivity, a citizen may tap the emergency trigger repeatedly, potentially creating duplicate incidents and dispatching multiple responder units to a single patient.
- **Decision**:
  Enforce mandatory client-generated `Idempotency-Key` headers (UUIDv4) on incident creation. The backend acquires a distributed Redis lock (`incident:lock:{key}`) with a 60-second TTL. Duplicate requests receive the existing in-flight or completed incident record without spawning secondary rows.
- **Consequences**:
  - *Positive*: Complete prevention of duplicate emergency records; guarantees deterministic system state during network retries.
  - *Negative*: Clients must generate and persist UUIDs across app restarts; incorporated into client SDK.

---

### ADR-0105: Stateless JWT + Revocable Redis Refresh Tokens & RBAC

- **Status**: Accepted
- **Context**:
  The platform serves distinct user classes (Citizens, Accredited Responders, Dispatchers, System Admins) with vastly different privilege boundaries. Emergency lookups must never require login, but responder actions demand strict credential verification.
- **Decision**:
  Use **stateless RS256-signed JWT access tokens** with short time-to-live (15 minutes), paired with **revocable refresh tokens** (UUIDv4) stored in Redis with a 30-day expiry. Role-Based Access Control (RBAC) is enforced at the controller layer.
- **Consequences**:
  - *Positive*: Fast signature validation without database queries on each request; instant session revocation capability via Redis token blacklisting.
  - *Negative*: Requires public/private key pair rotation procedures.

---

### ADR-0106: Offline-First Strategy for Facilities & First-Aid Content

- **Status**: Accepted
- **Context**:
  Jordan's geography features remote highway corridors and mountainous regions where cellular connectivity can drop. Emergency medical first-aid guidance and hospital emergency desk telephone numbers must remain accessible offline.
- **Decision**:
  Package verified hospital directories, 24/7 on-call pharmacy lists, and MoH-certified first-aid guides into versioned, compressed JSON content bundles cached locally on mobile devices (SQLite / AsyncStorage). Bundles update in the background using ETag manifest checks.
- **Consequences**:
  - *Positive*: Critical life support guides and facility phone numbers remain 100% accessible in airplane mode or during network blackouts.
  - *Negative*: Real-time ICU bed occupancy or dynamic wait times cannot be verified offline; UI explicitly displays "Offline Cached Directory - Call Ahead".

---

### ADR-0107: Hexagonal Port-and-Adapter Isolation for External Services

- **Status**: Accepted
- **Context**:
  Official integrations with Jordan Civil Defense (911), hospital information systems, and telecom SMS gateways are governed by administrative approvals, external network conditions, and regulatory accreditation.
- **Decision**:
  Implement all external integrations using **Ports and Adapters (Hexagonal Architecture)**. In local development and automated testing, mock adapters run unconditionally. Staging uses sandboxes; production requires mutual TLS (mTLS) and supervisory approval.
- **Consequences**:
  - *Positive*: Complete protection against accidental real dispatch calls from development/test; zero external vendor lock-in.
  - *Negative*: Requires maintaining interface abstractions and corresponding test mocks.

---

### ADR-0108: Ephemeral Geolocation Telemetry for Jordan PDPL Compliance

- **Status**: Accepted
- **Context**:
  Under the Jordan Personal Data Protection Law (PDPL), citizen location trails represent highly sensitive personal information. Storing historical breadcrumb trails creates substantial privacy liabilities.
- **Decision**:
  Live coordinates for citizens and responders exist **only in Redis memory** during an active emergency session with strict 15-minute TTL expirations. Upon incident resolution or cancellation, the telemetry trace is wiped immediately. Only anonymized governorate-level metrics and terminal audit timestamps are persisted to PostgreSQL.
- **Consequences**:
  - *Positive*: Total alignment with Jordan PDPL data minimization requirements; eliminates risk of location data leaks from disk backups.
  - *Negative*: Historical route analytics cannot be reconstructed; acceptable trade-off for healthcare privacy.
