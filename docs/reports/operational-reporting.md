# MED-RESCUE Operational Reporting & Analytics Architecture

This document specifies the operational reporting and analytics architecture for the **MED-RESCUE** platform in the Hashemite Kingdom of Jordan.

---

## 1. Governance Principles & Strict Constraints

1. **No Invented Operational Statistics**: Every metric is calculated via deterministic mathematical formulas from validated database events (`incidents`, `incident_assignments`, `incident_locations`, `duty_sessions`, `responder_locations`, and `audit_logs`).
2. **Prohibition of Unvalidated Performance Claims**: Claiming improvements in response times or resolution intervals is strictly prohibited without an authorized, historically validated pre-implementation baseline.
3. **Statutory Privacy & Aggregation Guarantee (Jordan PDPL 2023)**: Reports are strictly aggregated. ZERO Personally Identifiable Information (PII) or Protected Health Information (PHI) is exposed:
   - No citizen names or phone numbers.
   - No national identification numbers.
   - No private residential coordinates.
   - No raw clinical examination notes or handover details.
4. **Multi-Tenant Boundary Isolation**: Organization administrators (`org_admin`) are strictly confined to reports for their own accredited entity. Cross-tenant queries are blocked with `403 Forbidden`.
5. **Audited Export Controls**: Every CSV or JSON report generation is logged in an immutable append-only ledger (`audit_logs`) with the actor identity, IP address, correlation ID, and filter parameters.

---

## 2. Core Operational Metrics (8 Required Groups)

### Metric 1: Incident Volume

- **English Title**: Total Emergency Incident Volume
- **Arabic Title**: حجم وبلاغات الطوارئ الإجمالية
- **Mathematical Formula**:
  $$\text{Total Volume} = \sum \mathbf{1}_{\{ \text{created\_at} \in [\text{start\_date}, \text{end\_date}] \}}$$
- **Data Source**: `incidents.created_at`
- **Output Aggregations**:
  - `total_incidents`: Integer count.
  - `daily_volume`: Daily time-series breakdown `[{"date": "YYYY-MM-DD", "count": N}]`.
  - `hourly_distribution`: 24-hour frequency histogram `[{"hour": 0..23, "count": N}]`.
  - `peak_volume_period`: Window with the highest historical call density.
- **Baseline Requirement**: Comparisons require seasonal normalization against verified historical intake periods.

---

### Metric 2: Incident Categories & Clinical Acuity

- **English Title**: Medical Categories & ESI Triage Distribution
- **Arabic Title**: تصنيفات الحالات الطبية ومستويات الخطورة
- **Mathematical Formula**:
  $$\text{Category Percentage}_c = \frac{\text{Count}(c)}{\text{Total Incidents}} \times 100$$
- **Data Source**: `incidents.category`, `incidents.severity_level`
- **Output Aggregations**:
  - Categorical counts and percentages (Cardiac, Trauma, Respiratory, Burns, Pediatric, Road Traffic, etc.).
  - Emergency Severity Index (ESI 1 through 5) distribution.
  - Severity-by-category cross-tabulation matrix.
- **Clinical Significance**: Determines advanced life support (ALS) versus basic life support (BLS) paramedic readiness.

---

### Metric 3: Geographic Distribution

- **English Title**: Geographic Distribution across Jordan Governorates
- **Arabic Title**: التوزيع الجغرافي حسب المحافظات الأردنية
- **Mathematical Formula**:
  $$\text{Governorate Percentage}_g = \frac{\text{Count}(g)}{\text{Total Incidents}} \times 100$$
  $$\text{Geofence Compliance Rate} = \frac{\text{Coordinates within Jordan Bbox}}{\text{Total Coordinates}} \times 100$$
- **Data Source**: `incidents.governorate`, `incident_locations.latitude`, `incident_locations.longitude`
- **Jordan WGS84 Bounding Box**: $29.18^\circ\text{N} \le \text{Lat} \le 33.38^\circ\text{N}$ and $34.95^\circ\text{E} \le \text{Lon} \le 39.30^\circ\text{E}$.
- **Governorates Tracked**: Amman, Zarqa, Irbid, Aqaba, Balqa, Mafraq, Jerash, Ajloun, Madaba, Karak, Tafilah, Ma'an.

---

### Metric 4: Incident Status Lifecycle Distribution

- **English Title**: Incident Lifecycle Status Distribution (12 States)
- **Arabic Title**: توزيع الحالات عبر دورة حياة البلاغ
- **Mathematical Formula**:
  $$\text{Triage Progression Rate} = \frac{\text{Incidents with Status} \ne \text{'SUBMITTED'}}{\text{Total Incidents}} \times 100$$
- **Data Source**: `incidents.status`
- **12 Lifecycle States**: `SUBMITTED`, `PENDING_REVIEW`, `UNDER_REVIEW`, `APPROVED`, `ASSIGNED`, `ACCEPTED`, `EN_ROUTE`, `ARRIVED`, `IN_PROGRESS`, `COMPLETED`, `REJECTED`, `CANCELLED`.
- **Operational Utility**: Identifies dispatch triage queue latency and bottlenecks.

---

### Metric 5: Assignment Statistics

- **English Title**: Dispatcher & Proximity Assignment Statistics
- **Arabic Title**: إحصاءات التعيين وتوجيه الفرق الإسعافية
- **Mathematical Formulas**:
  $$\text{Acceptance Rate} = \frac{\text{Accepted Offers}}{\text{Total Offers Dispatched}} \times 100$$
  $$\text{Unassigned Rate} = \frac{\text{Active Unassigned Incidents}}{\text{Total Active Incidents}} \times 100$$
  $$\overline{T}_{\text{offer}} = \frac{1}{N}\sum (\text{offered\_at} - \text{created\_at})$$
  $$\overline{T}_{\text{acceptance}} = \frac{1}{M}\sum (\text{responded\_at} - \text{offered\_at})$$
- **Data Source**: `incident_assignments.assignment_status`, `offered_at`, `responded_at`
- **Operational Utility**: Measures field unit availability, proximity dispatch acceptance, and response team responsiveness.

---

### Metric 6: Completion Rates & Baseline Governance

- **English Title**: Incident Completion, Closure & Cancellation Rates
- **Arabic Title**: معدلات الإنجاز والإغلاق وأسباب الإلغاء
- **Mathematical Formulas**:
  $$\text{Completion Rate} = \frac{\text{Completed}}{\text{Completed} + \text{Cancelled} + \text{Rejected}} \times 100$$
  $$\text{Cancellation Rate} = \frac{\text{Cancelled}}{\text{Total Incidents}} \times 100$$
  $$\overline{T}_{\text{resolution}} = \frac{1}{K}\sum (\text{resolved\_at} - \text{created\_at})$$
- **Data Source**: `incidents.status`, `incidents.resolved_at`, `incidents.cancellation_reason`
- **Mandatory Baseline Notice**:
  > [!IMPORTANT]
  > **Clinical Governance Notice**: Duration metrics represent pure timestamp arithmetic between incident reception and official closure. System operators and administrators are strictly prohibited from asserting response time gains without comparing against an authorized pre-implementation baseline.

---

### Metric 7: Data Freshness & Telemetry SLA

- **English Title**: Telemetry Signal Freshness & GPS Precision SLA
- **Arabic Title**: جاهزية وحداثة إشارات التتبع الجغرافي GPS
- **Mathematical Formulas**:
  $$\text{Telemetry Freshness SLA} = \frac{\text{Pings with Latency} \le 15\text{s}}{\text{Total Pings}} \times 100$$
  $$\text{GPS Precision SLA} = \frac{\text{Pings with Accuracy} \le 100\text{m}}{\text{Total Pings}} \times 100$$
- **Data Source**: `responder_locations.recorded_at`, `accuracy_meters`, `duty_sessions.status`
- **Signal States**:
  - `LIVE`: Latency $\le 15$ seconds.
  - `STALE`: Latency between 15 and 300 seconds.
  - `OFFLINE`: Latency $> 300$ seconds or responder off-duty.
- **PDPL Statutory Purge**: Verifies 100% compliance with automated 24-hour deletion of high-resolution tracking coordinates.

---

### Metric 8: System Delivery Failures & Technical Error Rates

- **English Title**: System Delivery Failures & Technical Error Rates
- **Arabic Title**: إخفاقات التسليم البرمجي والأخطاء التقنية
- **Mathematical Formula**:
  $$\text{Failure Rate} = \frac{\text{Total Rejections} + \text{Timeouts} + \text{Throttles}}{\text{Total System Transactions}} \times 100$$
- **Data Source**: `audit_logs` (filtered by failure, rejection, out-of-bounds, and rate-limit actions).
- **Tracked Categories**:
  - Push dispatch notification delivery timeouts.
  - Out-of-bounds geographic coordinate rejections (HTTP 422).
  - Expired duty tracking attempts rejected.
  - Stale coordinate rejections ($> 300$s clock skew).
  - Optimistic locking concurrency collisions (HTTP 409).
  - OTP brute force mitigation throttles.

---

## 3. Role-Based Access Control (RBAC) Matrix

| Platform Role        | View National Reports | View Scoped Org Reports | Export Reports (CSV/JSON) | View Definitions |
| -------------------- | :-------------------: | :---------------------: | :-----------------------: | :--------------: |
| `system_admin`       |        ✅ Full        |         ✅ Full         |     ✅ Full (Audited)     |     ✅ Full      |
| `dispatcher`         |        ✅ Full        |        ✅ Scoped        |     ✅ Full (Audited)     |     ✅ Full      |
| `medical_supervisor` |        ✅ Full        |        ✅ Scoped        |     ✅ Full (Audited)     |     ✅ Full      |
| `org_admin`          |   ❌ Blocked (403)    |     ✅ Own Org Only     |   ✅ Own Org (Audited)    |     ✅ Full      |
| `verified_responder` |   ❌ Blocked (403)    |    ❌ Blocked (403)     |     ❌ Blocked (403)      |    ❌ Blocked    |
| `citizen`            |   ❌ Blocked (403)    |    ❌ Blocked (403)     |     ❌ Blocked (403)      |    ❌ Blocked    |

---

## 4. API Endpoints

### 1. `GET /api/v1/reports/operational`

Returns complete aggregated report.

**Parameters**:

- `preset`: `24h`, `7d`, `30d`, `90d`, `custom`.
- `start_date`: ISO timestamp (optional).
- `end_date`: ISO timestamp (optional).
- `governorate`: Filter by Jordanian governorate or `ALL`.
- `organization_id`: Scoped organization UUID.

**Headers**:

- `Authorization: Bearer <JWT>`
- `X-Correlation-ID: <string>`

---

### 2. `GET /api/v1/reports/definitions`

Returns formal definitions, formulas, and baseline requirements for all 8 metrics.

---

### 3. `GET /api/v1/reports/export`

Exports authorized reports in `csv` or `json` format.

**Parameters**:

- `format`: `csv` or `json`.
- `preset`, `start_date`, `end_date`, `governorate`, `organization_id`.

**Response**:

- File stream with `Content-Disposition: attachment; filename="med_rescue_report_<report_id>.<ext>"`.
- Automatically logs `AuditLog` entry with action `report:export_csv` or `report:export_json`.

---

## 5. Verification & Testing

Run all backend and frontend reporting tests:

```bash
# Backend pytest suite (93 tests total)
python -m pytest backend/tests/test_operational_reporting.py

# Frontend operational reporting suite (12 tests)
node --test apps/admin-dashboard/tests/operational-reporting.test.js

# Complete platform suite across mobile, admin, and backend
node --test apps/citizen-mobile/tests/*.test.js apps/responder-mobile/tests/*.test.js apps/admin-dashboard/tests/*.test.js
```
