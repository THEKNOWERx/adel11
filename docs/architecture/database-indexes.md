# MED-RESCUE: Database Indexing & Performance Strategy

This document specifies the indexing architecture for the MED-RESCUE PostgreSQL + PostGIS database, detailing spatial GiST indexes, partial indexes, compound constraints, and query optimization patterns.

---

## 1. PostGIS Spatial Indexes (GiST)

Standard B-Tree indexes cannot index two-dimensional or three-dimensional spatial coordinates. PostGIS utilizes **Generalized Search Tree (GiST)** indexing with R-Tree algorithms to enable sub-millisecond bounding box and nearest-neighbor searches.

### Spatial GiST Index Definitions

| Table                   | Column | Index Name                        | PostgreSQL DDL                                                                           | Primary Query Pattern                                                    |
| :---------------------- | :----- | :-------------------------------- | :--------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| `healthcare_facilities` | `geom` | `ix_facility_geom_gist`           | `CREATE INDEX ix_facility_geom_gist ON healthcare_facilities USING GIST (geom);`         | Nearest emergency hospital & 24/7 pharmacy queries via `ST_DWithin`.     |
| `incident_locations`    | `geom` | `ix_incident_location_geom_gist`  | `CREATE INDEX ix_incident_location_geom_gist ON incident_locations USING GIST (geom);`   | Matching active emergency incidents to nearby responder operating radii. |
| `responder_locations`   | `geom` | `ix_responder_location_geom_gist` | `CREATE INDEX ix_responder_location_geom_gist ON responder_locations USING GIST (geom);` | Candidate responder spatial filtering via `ST_DWithin` within 5 km.      |

### Query Pattern: High-Performance Facility Proximity Query

```sql
-- Optimal query leveraging GiST spatial index:
SELECT
    f.id,
    f.name_ar,
    f.facility_type,
    f.operating_status,
    ST_Distance(f.geom::geography, ST_SetSRID(ST_MakePoint(35.9106, 31.9539), 4326)::geography) / 1000.0 AS distance_km
FROM healthcare_facilities f
WHERE ST_DWithin(f.geom::geography, ST_SetSRID(ST_MakePoint(35.9106, 31.9539), 4326)::geography, 15000)
  AND f.has_emergency_room = true
  AND f.operating_status != 'CLOSED_TEMPORARY'
ORDER BY f.geom <-> ST_SetSRID(ST_MakePoint(35.9106, 31.9539), 4326)
LIMIT 20;
```

_Note: The `<->` operator performs an index-assisted K-Nearest Neighbors (KNN) distance sort using the GiST index without a full table scan._

---

## 2. Partial (Filtered) Indexes

Partial indexes index only a subset of table rows matching a predicate, reducing index size and dramatically speeding up high-frequency query paths.

```sql
-- 1. Active On-Duty Responders Only (High-frequency candidate search)
CREATE INDEX ix_active_on_duty_responders
ON responder_profiles (id, operating_radius_meters)
WHERE is_on_duty = true AND verification_status = 'VERIFIED';

-- 2. Open / Active Emergency Incidents Only (Excludes millions of historical records)
CREATE INDEX ix_active_incidents_governorate
ON incidents (governorate, status, created_at)
WHERE status NOT IN ('RESOLVED', 'CANCELLED', 'FALSE_ALARM', 'REJECTED');

-- 3. Unread Notifications Only (Instant badge count query)
CREATE INDEX ix_unread_user_notifications
ON notifications (user_id, priority)
WHERE is_read = false;

-- 4. Active Device Sessions (Fast JWT refresh check)
CREATE INDEX ix_active_device_sessions
ON device_sessions (refresh_token_hash, user_id)
WHERE is_revoked = false;
```

---

## 3. High-Frequency B-Tree & Compound Indexes

| Table                  | Columns Indexed                     | Type            | Purpose                                                       |
| :--------------------- | :---------------------------------- | :-------------- | :------------------------------------------------------------ |
| `users`                | `phone`                             | Unique B-Tree   | Instant phone OTP authentication lookup.                      |
| `users`                | `email`                             | Unique B-Tree   | Admin/staff portal credential lookup.                         |
| `incidents`            | `idempotency_key`                   | Unique B-Tree   | Guaranteed duplicate prevention during multi-tap submissions. |
| `incidents`            | `status`, `category`, `governorate` | B-Tree          | Operations Room real-time dashboard filtering.                |
| `audit_logs`           | `correlation_id`                    | B-Tree          | End-to-end incident trace reconstruction.                     |
| `audit_logs`           | `timestamp`, `action`               | Compound B-Tree | Regulatory audit compliance report generation.                |
| `organization_members` | `organization_id`, `user_id`        | Unique Compound | Multi-tenant membership constraint and RBAC lookup.           |
| `facility_services`    | `facility_id`, `service_code`       | Unique Compound | Fast facility clinical capability joins.                      |
| `responder_locations`  | `recorded_at`                       | B-Tree          | Automated 24-hour retention purge worker filtering.           |

---

## 4. Maintenance & Autovacuum Strategy for PostGIS Tables

Due to frequent coordinate insertions and deletions in `responder_locations`:

1. **Aggressive Autovacuum**:
   ```sql
   ALTER TABLE responder_locations SET (
       autovacuum_vacuum_scale_factor = 0.05,
       autovacuum_vacuum_cost_limit = 1000
   );
   ```
2. **Weekly Spatial Index Reindex**:
   Schedule non-blocking reindex for PostGIS tables:
   ```sql
   REINDEX TABLE CONCURRENTLY responder_locations;
   REINDEX TABLE CONCURRENTLY healthcare_facilities;
   ```
