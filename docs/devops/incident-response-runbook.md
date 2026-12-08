# MED-RESCUE Jordan: Incident Response Runbook

**Operational Protocols, Escalation Matrices, and Blameless Post-Mortem Standard**

> **Classification**: Mission-Critical Emergency System Operations  
> **Target Severity Response**: P0 Critical $\le 15\text{ minutes}$ | P1 High $\le 30\text{ minutes}$  
> **Liaison Mandate**: Direct escalation to Civil Defense Directorate (CDD / 911) liaison for P0 events.

---

## 1. Incident Severity Classification Matrix

Incidents are classified based on life-safety impact, service availability, and field response operations in Jordan:

```mermaid
graph TD
    Alert["Incident Trigger (Alertmanager / CDD Escalation / Citizen Report)"] --> Classify{"Assess Operational Impact"}
    Classify -->|Platform Down / Emergency Calling Fails| P0["SEV-0 / P0: Critical Life-Safety (< 15m)"]
    Classify -->|Telemetry Lag > 30s / Dispatch Latency| P1["SEV-1 / P1: High Operational (< 30m)"]
    Classify -->|Dashboard Glitch / Report Export Down| P2["SEV-2 / P2: Medium Degradation (< 2h)"]
    Classify -->|Minor Visual Quirk / Non-Urgent Bug| P3["SEV-3 / P3: Low Priority (Next Sprint)"]
```

| Severity Level            | Definition & Operational Symptoms                                                                                                         |       Response SLA       | Required Responders & Escalation                                             |
| :------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------- | :----------------------: | :--------------------------------------------------------------------------- |
| **P0 - Critical (SEV-0)** | Total platform outage; emergency 911 shortcut failure; dispatcher unable to access command dashboard; database corruption.                | **$\le 15\text{ mins}$** | Incident Commander, Lead Backend Engineer, DevOps Lead, CDD Liaison Officer. |
| **P1 - High (SEV-1)**     | Real-time telemetry streaming degraded ($> 30\text{s}$ lag); push notifications failing to reach field responders; Redis cluster failure. | **$\le 30\text{ mins}$** | On-Call DevOps Engineer, Lead Systems Engineer.                              |
| **P2 - Medium (SEV-2)**   | Operations Dashboard reporting export failing; facility registry update lag; non-critical API rate limiting false positives.              | **$\le 2\text{ hours}$** | On-Call Application Engineer.                                                |
| **P3 - Low (SEV-3)**      | Minor cosmetic UI alignment quirk; translation typo in non-critical settings screen; non-blocking analytics latency.                      |  **Next Business Day**   | Engineering Product Team (Backlog sprint).                                   |

---

## 2. Incident Command Structure

During any P0 or P1 incident, an emergency Incident Command Team is mobilized immediately:

1. **Incident Commander (IC)**:
   - Owns the response lifecycle, coordinates team actions, and makes final technical and operational decisions (e.g., approving rollbacks or failovers).
2. **Technical Lead (TL)**:
   - Leads diagnostic investigation, code rollbacks, database restoration, and server remediation.
3. **Communications Lead (CL)**:
   - Maintains external communication with the Civil Defense Directorate (911 Central Operations), Ministry of Health, and public status page.

---

## 3. Immediate Action Protocols for Critical Incidents (P0 / P1)

### Phase 1: Mobilization & Communication Bridge (0 to 5 Minutes)

1. PagerDuty alert triggers automated on-call telephone call and SMS to primary engineer.
2. If unacknowledged within 5 minutes, escalation policy alerts secondary engineer and Engineering Director.
3. Incident Commander establishes audio conference bridge and opens dedicated incident channel `#incident-YYYYMMDD-critical`.
4. Update public status page (`status.medrescue.jo`):
   > **الحالة: جاري التعامل مع عطل فني في خوادم النظام - يرجى الاتصال برقم الدفاع المدني 911 فوراً لأي حالة طارئة**  
   > _STATUS: Technical issue under investigation. For immediate medical emergencies, call 911 directly._

### Phase 2: Diagnosis & Mitigation (5 to 15 Minutes)

1. Inspect live container status on host:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.prod.yml ps
   ```
2. Inspect real-time Nginx and Backend error logs:
   ```bash
   docker logs --tail 200 -f medrescue-prod-backend
   docker logs --tail 200 -f medrescue-prod-nginx
   ```
3. Check PostgreSQL connection status:
   ```bash
   docker exec medrescue-prod-pgbouncer pgbouncer -u pgbouncer -c "SHOW POOLS;"
   ```
4. If a faulty deployment caused the outage, execute **Playbook 1 Container Rollback** immediately:
   ```bash
   bash scripts/rollback.sh
   ```

### Phase 3: External Authority Escalation

If P0 outage exceeds 15 minutes:

- Communications Lead contacts the **Civil Defense Directorate Operations Duty Officer** via direct emergency line:
  - Report exact nature of platform outage.
  - Confirm all field units should rely 100% on standard CDD radio dispatch (`توجيه العمليات عبر أجهزة اللاسلكي`).

---

## 4. Blameless Post-Mortem & Root Cause Analysis (RCA) Standard

Within **48 hours** of resolving any P0 or P1 incident, a mandatory blameless post-mortem must be published using the standardized template:

```markdown
================================================================================
MED-RESCUE INCIDENT POST-MORTEM & ROOT CAUSE ANALYSIS (RCA)
================================================================================

Incident Reference : INC-202611-001
Date of Incident : YYYY-MM-DD
Duration of Outage : XX minutes (Start UTC: ____ | End UTC: ____)
Severity Level : [ ] P0 - Critical [ ] P1 - High
Incident Commander : ___________________________
Technical Lead : ___________________________

1. EXECUTIVE SUMMARY:
   Brief non-technical description of what occurred, user impact, and resolution.

2. IMPACT ASSESSMENT:
   - Total downtime minutes: _________
   - Affected services: [ ] Citizen App [ ] Responder App [ ] Dashboard [ ] API Gateway
   - Estimated failed incident submissions: _________
   - Estimated delayed telemetry updates: _________

3. TIMELINE OF EVENTS (UTC / Asia-Amman):
   - 02:14 UTC: Automated alert triggered by Prometheus (HighHttp5xxErrorRate).
   - 02:17 UTC: Incident Commander acknowledged PagerDuty page.
   - 02:22 UTC: Root cause identified as connection pool exhaustion in PgBouncer.
   - 02:28 UTC: Temporary connection limit increased; PgBouncer reloaded.
   - 02:32 UTC: Healthchecks passed; 5xx errors dropped to 0.0%. Incident resolved.

4. ROOT CAUSE ANALYSIS (5-WHYS METHODOLOGY):
   - Why did the API return 500 errors? -> Connection to database was rejected.
   - Why was it rejected? -> PgBouncer reached MAX_CLIENT_CONN limit of 500.
   - Why did client connections spike? -> Long-running unindexed spatial query stalled worker threads.
   - Why was query unindexed? -> Facility staging migration omitted spatial index on temporary staging table.
   - Why was it omitted? -> CI migration linter did not catch unindexed geometry column.

5. ACTION ITEMS & PREVENTIVE ENGINEERING:
   - [P1] Add spatial index on facility staging table (Assigned to: Lead DB Engineer, Due: YYYY-MM-DD)
   - [P2] Add automated CI linter checking for missing indexes on foreign keys and geometries (Due: YYYY-MM-DD)
   - [P2] Configure Alertmanager warning at 70% connection pool capacity (Due: YYYY-MM-DD)
     \================================================================================
```
