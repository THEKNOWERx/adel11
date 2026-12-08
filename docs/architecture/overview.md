# MED-RESCUE System Architecture

## 1. High-Level Architecture

MED-RESCUE connects citizens, emergency medical responders, and healthcare facility managers across Jordan using a high-reliability, low-latency micro-modular architecture:

```
[ Citizen Mobile App ]       [ Responder Mobile App ]       [ Admin Dashboard ]
(React Native / Expo)         (React Native / Expo)           (Next.js App)
         │                             │                            │
         ▼                             ▼                            ▼
  [ Cloudflare Edge / WAF / SSL Termination / Rate Limiting (Jordan Region) ]
                                       │
                                       ▼
                       [ FastAPI Core Backend Services ]
                                       │
             ┌─────────────────────────┴─────────────────────────┐
             ▼                                                   ▼
[ PostgreSQL 16 + PostGIS ]                                  [ Redis 7 ]
- Facility Geometries & GIS Indexes                          - Session Store
- Verified Responder Directories                             - Spatial Cache
- Incident Records (Encrypted at rest)                       - Ephemeral Telemetry
```

## 2. Monorepo Organization

- **Apps Layer (`apps/`)**: Native mobile and web user interfaces, consuming shared packages.
- **Packages Layer (`packages/`)**: Zero-dependency domain types, strict validation schemas, design tokens, and the canonical HTTP API client.
- **Backend Layer (`backend/`)**: Asynchronous Python API service managing business rules, persistence, and spatial logic.
- **Infrastructure Layer (`infrastructure/`)**: Docker container declarations, database bootstrap scripts, and deployment topologies.

## 3. Reliability & Offline-First Strategy

Jordan's geographical diversity includes urban density (Amman, Zarqa) and remote desert or mountainous corridors (Wadi Rum, Dana, Badia) where mobile connectivity may experience degradation:

- The Citizen Mobile client caches critical first-aid guidance and offline hospital directories locally.
- Map overlays utilize vector tiles with local caching for low-bandwidth operation.
- Network requests route through retry policies with exponential backoff.
