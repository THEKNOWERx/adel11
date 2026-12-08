# Secure Responder Location Management Architecture

## 1. Overview & Regulatory Purpose

The **MED-RESCUE Responder Location Management Engine** provides cryptographically authenticated, duty-bound geographical telemetry tracking for accredited emergency first responders (physicians, paramedics, and EMTs) in the Hashemite Kingdom of Jordan.

The architecture is built from the ground up to strictly uphold the **Jordan Personal Data Protection Law (PDPL)**:

> **Core Privacy Rule**: _No first responder shall be tracked outside an active, authorized, and consented work session. Telemetry collection terminates unconditionally upon shift conclusion or transition to off-duty._

---

## 2. Fulfillment of Key Requirements

### 1. Explicit Consent

- Responders must furnish explicit affirmative consent (`consent_granted=True`) before beginning any duty shift.
- Refusing or revoking consent immediately blocks duty session activation and causes any telemetry ingestion to fail with `403 Forbidden (MISSING_CONSENT)`.

### 2. Authorized Duty Sessions

- Duty shifts have a deterministic lifecycle: `ACTIVE` $\to$ `ENDED` (or `EXPIRED` / `REVOKED`).
- Enforces scheduled shift duration boundaries (1 to 12 hours max).
- Shift expiration rule: Once `scheduled_end_at` timestamp passes, the session is transitioned to `EXPIRED`, and the responder profile is placed `OFF_DUTY`. Any subsequent coordinate submission is blocked with `403 Forbidden (DUTY_SESSION_EXPIRED)`.

### 3. Location Updates & Geographic Boundary Enforcement

- Telemetry endpoint: `POST /api/v1/responder/location`.
- Coordinates must lie strictly within the Hashemite Kingdom of Jordan bounding box:
  $$\text{Latitude: } 29.18^\circ\text{N} \le \text{lat} \le 33.38^\circ\text{N}$$
  $$\text{Longitude: } 34.95^\circ\text{E} \le \text{lng} \le 39.30^\circ\text{E}$$
- Out-of-bounds telemetry is rejected by both the Pydantic schema and the domain service with `400 Bad Request (OUT_OF_BOUNDS_LOCATION)`.

### 4. Location Accuracy Controls

- Enforces life-safety accuracy threshold: horizontal error `accuracy_meters <= 100.0`.
- Inaccurate readings (>100m error) are rejected with `400 Bad Request (INACCURATE_LOCATION)` to prevent misleading dispatch assignments.

### 5. Update Timestamps & Stale Location Detection

- Telemetry timestamps (`recorded_at`) are validated against server UTC:
  - **Stale Telemetry Guard**: Rejects updates older than 300 seconds (5 minutes) with `400 Bad Request (STALE_COORDINATES)`.
  - **Clock Skew Guard**: Rejects timestamps more than 60 seconds in the future with `400 Bad Request (FUTURE_TIMESTAMP)`.

### 6. Anti-Replay & Duplicate Update Rejection

- Protects against network replays and sensor flapping: Rejects updates with identical timestamps or zero spatial displacement within 0.5s with `409 Conflict (DUPLICATE_LOCATION_UPDATE)`.

### 7. Multi-Tenant Organization Isolation

- Responders and dispatchers belong to authorized healthcare organizations (`OrganizationMember`).
- Cross-tenant access is strictly forbidden: A dispatcher from Organization A cannot view the live location or history of a responder from Organization B. Attempted cross-tenant access is blocked with `403 Forbidden (CROSS_TENANT_ACCESS_DENIED)`.
- System administrators hold global supervisory access.

### 8. Immutable Access Auditing

- Every query to view a responder's location (`GET /api/v1/responder/{responder_id}/location`) records an append-only entry in `audit_logs` capturing `actor_user_id`, `actor_role`, `resource_id`, `correlation_id`, `timestamp`, and `ip_address_hash`.

### 9. Truthful Freshness & Zero False Live Status

- When querying locations for dispatch dashboards:
  - $\text{Age} \le 60\text{s}$: `freshness_status = 'LIVE'`, `is_live = True`
  - $60\text{s} < \text{Age} \le 300\text{s}$: `freshness_status = 'STALE'`, `is_live = False`
  - $\text{Age} > 300\text{s}$ or unit off-duty: `freshness_status = 'OFFLINE'`, `is_live = False`
- **Zero False Live Status**: No unit is presented as "LIVE" if its location update is older than 60 seconds or if the unit is off duty.

### 10. Duty Termination Handling

- Calling `POST /api/v1/responder/duty/end` transitions the shift to `ENDED`, marks `is_on_duty = False`, and broadcasts a `DUTY_TERMINATED` notification to active subscribers.
- Tracking immediately halts. Submissions attempted after duty conclusion fail with `403 Forbidden (DUTY_SESSION_INACTIVE)`.

### 11. Statutory 24-Hour Retention Purge (Jordan PDPL)

- Location breadcrumbs are ephemeral: `POST /api/v1/responder/location/retention/purge` deletes all rows in `responder_locations` older than 24 hours.
- Purge statistics are recorded in `data_retention_records`.

### 12. Real-Time Telemetry Hub & Reconnection Support

- `RealtimeLocationManager` maintains organization-scoped subscriber channels.
- **Reconnection Support**: When a dispatcher reconnects or opens the live board, the hub automatically replays last-known positions with calculated age and freshness badges.

---

## 3. Database Schema Entities

```
+-------------------------------------------------------+
|                     duty_sessions                     |
+-------------------------------------------------------+
| id                      : UUID (PK)                   |
| responder_profile_id    : UUID (FK -> responder)       |
| organization_id         : UUID (FK -> organization)   |
| started_at              : DateTime (UTC)              |
| scheduled_end_at        : DateTime (UTC)              |
| ended_at                : DateTime (UTC, Nullable)    |
| status                  : VARCHAR(30)                 |
| consent_granted         : BOOLEAN                     |
| consent_recorded_at     : DateTime (UTC)              |
| operating_radius_meters : INTEGER                     |
| termination_reason      : VARCHAR(255)                |
| ended_by_user_id        : UUID (FK -> user, Nullable) |
| last_location_at        : DateTime (UTC, Nullable)    |
+-------------------------------------------------------+
                           |
                           v 1:N
+-------------------------------------------------------+
|                  responder_locations                  |
+-------------------------------------------------------+
| id                      : UUID (PK)                   |
| responder_profile_id    : UUID (FK -> responder)       |
| duty_session_id         : UUID (FK -> duty_session)   |
| incident_id             : UUID (FK -> incident, Null) |
| latitude                : NUMERIC(10, 7)              |
| longitude               : NUMERIC(10, 7)              |
| geom                    : Geometry(Point, 4326) GiST  |
| accuracy_meters         : NUMERIC(6, 2)               |
| speed_kmh               : NUMERIC(5, 2)               |
| bearing_degrees         : NUMERIC(5, 2)               |
| recorded_at             : DateTime (UTC) (Indexed)    |
+-------------------------------------------------------+
```

---

## 4. Test Verification Matrix

All 16 security and operational test cases pass deterministically:

1. `test_start_duty_session_with_explicit_consent`: Verified.
2. `test_missing_consent_rejects_duty_session`: Verified (403 `MISSING_CONSENT`).
3. `test_do_not_track_outside_authorized_work_sessions`: Verified (403 `DUTY_SESSION_INACTIVE`).
4. `test_expired_duty_session_rejects_location_telemetry`: Verified (403 `DUTY_SESSION_EXPIRED`).
5. `test_stale_coordinates_rejected`: Verified (400 `STALE_COORDINATES`).
6. `test_future_timestamp_rejected`: Verified (400 `FUTURE_TIMESTAMP`).
7. `test_duplicate_updates_rejected`: Verified (409 `DUPLICATE_LOCATION_UPDATE`).
8. `test_cross_organization_access_denied`: Verified (403 `CROSS_TENANT_ACCESS_DENIED`).
9. `test_authorized_organization_access_and_audit_logging`: Verified (AuditLog created).
10. `test_stale_location_detection_and_no_false_live_status`: Verified (`is_live = False` for age >60s).
11. `test_duty_termination_stops_tracking_immediately`: Verified.
12. `test_retention_purge_of_telemetry_older_than_24_hours`: Verified (PDPL purge).
13. `test_realtime_location_hub_subscription_and_reconnection`: Verified (replay + freshness).
14. `test_inaccurate_location_exceeding_100m_rejected`: Verified (accuracy <= 100m).
15. `test_coordinates_outside_jordan_rejected`: Verified (bounds checked).
16. `test_unverified_or_suspended_responder_rejected`: Verified (`UNAUTHORIZED_TRACKING`).
