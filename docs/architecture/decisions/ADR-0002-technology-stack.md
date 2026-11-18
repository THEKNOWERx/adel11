# ADR-0002: Technology Stack Selection

- **Status**: Accepted
- **Date**: 2026-11-18
- **Context**:
  The platform must serve high-concurrency mobile traffic during regional emergencies, execute sub-second geospatial nearest-facility queries, provide instant Arabic/English localization, and deliver native-grade mobile performance across Android and iOS in Jordan.

- **Decision**:
  1. **Mobile (Apps)**: React Native with Expo SDK (Expo Router, TypeScript). Provides rapid cross-platform deployment, native map integration, and first-class OTA updates.
  2. **Admin Web**: Next.js (App Router, Tailwind CSS). Offers SSR for secure authenticated admin views, high performance, and rapid layout development.
  3. **Backend API**: Python 3.12+ with FastAPI, Pydantic v2, and SQLAlchemy 2.0. Delivers asynchronous concurrency, automatic OpenAPI schemas, and python ecosystem interoperability for geospatial libraries.
  4. **Database & Geospatial Engine**: PostgreSQL 16 with PostGIS extension. PostGIS is the gold standard for spatial indexing (R-Tree / GIST indexes) and distance calculations within Jordan's coordinate space.
  5. **Caching**: Redis 7 for low-latency session and nearest-facility cache.

- **Consequences**:
  - High developer productivity with typed contracts across the entire stack.
  - Native performance on mobile devices with low battery drain.
  - PostgreSQL with PostGIS ensures scalable queries for thousands of facilities and responders.
