# MED-RESCUE Controlled Pilot Rollback & Decommissioning Plan

**Document ID**: `MED-PILOT-RBK-006`  
**Version**: 1.0.0  
**Jurisdiction**: Hashemite Kingdom of Jordan  
**Scope**: Emergency Suspension, Mode Downgrade, Public Communication, and Data Purging Protocols

---

## 1. Rollback Mandate & Principles

This Rollback Plan defines the operational, technical, and regulatory mechanisms to immediately halt or downgrade MED-RESCUE pilot operations in the Hashemite Kingdom of Jordan should clinical safety, operational integrity, or regulatory compliance be compromised.

### Core Principles:

1. **Safety Over Continuity**: At no time will platform continuity take precedence over public safety or patient wellbeing.
2. **Deterministic Fallbacks**: Every advanced mode (Mode B, Mode C) has an automated, instantaneous rollback path to Mode A (Read-only Directory & First-Aid).
3. **Audit Preservation**: Data purging applies strictly to personal location traces and user credentials; tamper-evident audit logs of the rollback event are preserved for regulatory inspection.

---

## 2. Rollback Triggers & Severity Thresholds

```mermaid
graph TD
    Trigger{Rollback Trigger Detected}

    Trigger -->|Level 1: Clinical Near-Miss / 911 Confusion| RT1[Action: Emergency Suspension of Mode B / Drop to Mode A]
    Trigger -->|Level 2: Live Dispatch Interference| RT2[Action: Master Technical Kill-Switch / Lockout]
    Trigger -->|Level 3: Regulatory / PDPL Injunction| RT3[Action: Full Platform Decommission & Data Purge]
    Trigger -->|Level 4: High Technical Failure Rate| RT4[Action: Temporary Ingress Maintenance Freeze]
```

### Trigger Classification Table:

| Trigger Level | Classification              | Specific Events                                                                         | Action Required                                           | Authorization Authority                  | Execution Time            |
| :------------ | :-------------------------- | :-------------------------------------------------------------------------------------- | :-------------------------------------------------------- | :--------------------------------------- | :------------------------ |
| **RED-01**    | Clinical Safety Red Line    | Citizen relies on app during actual cardiac arrest/trauma; delays calling 911.          | **Immediate Drop to Mode A + In-App 911 Banner Override** | Medical Safety Officer or Pilot Director | **$< 30\text{ seconds}$** |
| **RED-02**    | National 911 Network Breach | Any simulated signal or telemetry detected on CDD live CAD network.                     | **Master Kill-Switch: Sever all API dispatch endpoints**  | Technical Operations Lead or CDD Liaison | **$< 10\text{ seconds}$** |
| **RED-03**    | Regulatory Injunction       | Cease-and-desist order issued by MoH, MoDEE, or Ministry of Interior.                   | **Total Platform Shutdown & Decommissioning**             | Steering Committee / Legal Counsel       | **$< 60\text{ minutes}$** |
| **AMBER-01**  | Data Privacy Anomaly        | Responder location logged outside duty session; encryption certificate breach.          | **Suspend Responder Subsystem & Purge Active Sessions**   | Privacy & Compliance Officer             | **$< 15\text{ minutes}$** |
| **AMBER-02**  | Technical Degradation       | Backend API 5xx errors $> 5\%$ or geospatial service unavailable for $> 15\text{ min}$. | **Downgrade to Static Offline Mode / Nginx Cache**        | On-Call DevOps Engineer                  | **$< 5\text{ minutes}$**  |

---

## 3. Step-by-Step Rollback Playbooks

### Playbook 1: Instant Mode B $\longrightarrow$ Mode A Downgrade (Simulation Freeze)

_Execution Goal: Instantly suppress all simulated dispatch, push alerts, and tracking while keeping the verified facility directory operational._

1. **Activate Admin Simulation Freeze**:
   - Navigate to `https://dashboard.medrescue.jo/admin/safety-controls`.
   - Engage toggle: `PILOT_MODE_B_ENABLED = false`.
   - Enter Master Security Key (or execute CLI command via bastion: `python scripts/admin_override.py --freeze-simulation`).
2. **WebSocket & Worker Severing**:
   - Backend invalidates all active simulation channels and terminates active `ON_DUTY` sessions:
   ```bash
   # Automated script executed by DevOps
   docker exec -it medrescue-backend python -c "
   from app.services.duty_service import emergency_terminate_all_duties;
   from app.services.websocket_service import broadcast_simulation_abort;
   emergency_terminate_all_duties(reason='ADMIN_ROLLBACK');
   broadcast_simulation_abort();
   "
   ```
3. **Mobile Client Notification**:
   - Connected responder and citizen apps receive high-priority broadcast:
     - _Arabic_: "تم إيقاف التمارين التجريبية مؤقتاً بأمر إدارة البرنامج. في حالات الطوارئ اتصل بـ 911."
     - _English_: "Simulation exercises have been temporarily suspended by pilot management. In emergencies dial 911."
4. **Verification**:
   - Confirm supervisor dashboard displays zero active drills within 15 seconds.

---

### Playbook 2: Master Technical Kill-Switch (Total Platform Lockout)

_Execution Goal: In the event of a catastrophic system malfunction or live network conflict, lock the platform and direct all users immediately to the native phone dialer._

1. **Edge-Level Ingress Override**:
   - Replace Nginx active routing configuration with the Emergency Maintenance Static Page:
   ```bash
   # On Ingress Host
   cp /etc/nginx/templates/emergency-911-override.conf /etc/nginx/conf.d/default.conf
   nginx -s reload
   ```
2. **Emergency Landing Display**:
   - All web and API endpoints return HTTP 503 with a stark, zero-dependency HTML emergency screen:
     - Prominent clickable link: `tel:911` (Civil Defense Directorate).
     - Clear notice that the digital service is offline for scheduled maintenance.
3. **Database Network Isolation**:
   - Isolate the PostgreSQL database container from external routing:
   ```bash
   docker network disconnect ingress-net medrescue-backend
   ```

---

### Playbook 3: Orderly Pilot Decommissioning & Data Purge (Jordan PDPL Compliant)

_Execution Goal: End of pilot program or regulatory termination requiring complete sanitization of test participant data._

```mermaid
sequenceDiagram
    autonumber
    participant SC as Pilot Steering Committee
    participant Ops as Technical Operations Team
    participant DB as Production PostgreSQL + PostGIS
    participant S3 as Cold Storage Archive
    participant MoDEE as MoDEE Data Protection Unit

    SC->>Ops: Issue Formal Pilot Termination Decree
    Ops->>DB: Execute Read-Only Lockout
    Ops->>DB: Trigger Encrypted Golden Master DB Snapshot (scripts/backup.sh)
    Ops->>S3: Upload Encrypted Archive with SHA-256 Checksum
    Note over Ops,DB: Initiate PDPL Article 12 Data Purge
    Ops->>DB: Purge Citizen and Responder Personal Identifiers
    Ops->>DB: Wipe Responder GPS Location Histories
    Ops->>DB: Anonymize Audit Telemetry
    Ops->>MoDEE: Submit Signed Certificate of Data Sanitization (Form PDPL-SAN-01)
```

#### Detailed Data Purging Commands:

```sql
-- Executed inside encrypted maintenance container
BEGIN;
-- 1. Wipe all responder GPS coordinates and breadcrumbs
TRUNCATE TABLE responder_location_updates CASCADE;
TRUNCATE TABLE responder_duty_sessions CASCADE;

-- 2. Anonymize user phone numbers and device tokens
UPDATE users
SET phone_number = 'DELETED_' || id,
    device_token = NULL,
    hashed_password = 'DELETED',
    is_active = FALSE
WHERE role IN ('CITIZEN_PILOT', 'RESPONDER_PILOT');

-- 3. Wipe simulated incident notes
UPDATE incidents
SET description = '[REDACTED_POST_PILOT]',
    reporter_contact = NULL
WHERE is_simulated = TRUE;

COMMIT;
```

---

## 4. Multi-Agency Communication & Incident Notification Plan

In the event of a pilot rollback or emergency termination, the following communication matrix must be executed:

```
+------------------------------------------------------------------------------------+
|                         ROLLBACK COMMUNICATIONS MATRIX                             |
+------------------------------------------------------------------------------------+
| STAKEHOLDER            | TIMELINE   | CHANNEL               | RESPONSIBLE LEAD    |
+------------------------+------------+-----------------------+---------------------+
| Civil Defense (CDD)    | < 5 mins   | Direct Dedicated Desk | CDD Liaison Officer |
| Ministry of Health     | < 15 mins  | Secure Phone / Memo   | Medical Safety Off. |
| MoDEE Data Unit        | < 24 hours | Formal PDPL Notice    | Privacy Officer     |
| Volunteer Responders   | < 5 mins   | In-App & SMS Blast    | Volunteer Coord.    |
| Enrolled Citizens      | < 10 mins  | In-App Notification   | Communications Lead |
| Media / General Public | < 2 hours  | Joint Press Statement | MoH Spokesperson    |
+------------------------------------------------------------------------------------+
```

### Approved Rollback Broadcast Messaging (Bilingual):

> **In-App Urgent Notification (Arabic)**:  
> "تنويه هام: تم تعليق المرحلة التجريبية لتطبيق MED-RESCUE لإجراء تحديثات فنية روتينية. نؤكد أن التطبيق ليس بديلاً عن خدمات الطوارئ الرسمية. للحالات الطارئة، يرجى الاتصال مباشرة بالدفاع المدني على الرقم 911."

> **In-App Urgent Notification (English)**:  
> "Important Notice: The MED-RESCUE pilot phase has been temporarily suspended for technical updates. Please remember that this application is not a substitute for national emergency services. In any emergency, call Civil Defense immediately at 911."

---

## 5. Post-Rollback Review & Re-authorization Requirements

Following any Level Red or Level Amber rollback, operations cannot resume until:

1. Complete Root Cause Analysis (RCA) is conducted using the standard 5-Whys methodology.
2. Corrective and Preventive Actions (CAPA) are implemented and validated in the local staging environment.
3. Unanimous written authorization to re-open the pilot is granted by the Pilot Steering Committee (MoH, CDD, Technical Director).
