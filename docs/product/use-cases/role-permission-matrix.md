# MED-RESCUE: Role-Permission Matrix (RBAC)

This document specifies the authoritative Role-Based Access Control (RBAC) permissions matrix for MED-RESCUE.

---

## 1. Master Permissions Matrix

| Permission Key                   | Description                                      |  Citizen  | Verified Responder | Dispatcher | Facility Admin  | Medical Reviewer | System Admin | Super Admin |
| :------------------------------- | :----------------------------------------------- | :-------: | :----------------: | :--------: | :-------------: | :--------------: | :----------: | :---------: |
| **EMERGENCY NAVIGATION & CALL**  |                                                  |           |                    |            |                 |                  |              |             |
| `call:911_direct`                | Trigger direct cellular call to Jordan 911       | **ALLOW** |     **ALLOW**      | **ALLOW**  |    **ALLOW**    |    **ALLOW**     |  **ALLOW**   |  **ALLOW**  |
| `facilities:read_public`         | Query emergency hospitals & 24/7 pharmacies      | **ALLOW** |     **ALLOW**      | **ALLOW**  |    **ALLOW**    |    **ALLOW**     |  **ALLOW**   |  **ALLOW**  |
| `firstaid:read_offline`          | View MoH-certified first-aid guides              | **ALLOW** |     **ALLOW**      | **ALLOW**  |    **ALLOW**    |    **ALLOW**     |  **ALLOW**   |  **ALLOW**  |
| **INCIDENT LIFECYCLE**           |                                                  |           |                    |            |                 |                  |              |             |
| `incident:create_request`        | Submit assistance request (Jordan bounds)        | **ALLOW** |        DENY        |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:read_own`              | Stream updates for own active incident session   | **ALLOW** |        DENY        |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:cancel_own`            | Cancel own incident before responder arrival     | **ALLOW** |        DENY        |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:receive_alert`         | Receive nearby emergency proximity alerts        |   DENY    |     **ALLOW**      |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:accept_reject`         | Accept or decline proximity incident alert       |   DENY    |     **ALLOW**      |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:stream_telemetry`      | Broadcast live transit GPS during response       |   DENY    |     **ALLOW**      |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:update_on_scene`       | Mark arrival & record CDD handover               |   DENY    |     **ALLOW**      |    DENY    |      DENY       |       DENY       |     DENY     |    DENY     |
| `incident:read_all_active`       | View all active incidents in governorates        |   DENY    |        DENY        | **ALLOW**  |      DENY       |       DENY       |     DENY     |  **ALLOW**  |
| `incident:manual_escalate`       | Protocolized telephone escalation to 911         |   DENY    |        DENY        | **ALLOW**  |      DENY       |       DENY       |     DENY     |  **ALLOW**  |
| `incident:flag_false_alarm`      | Mark request as accidental or invalid            |   DENY    |        DENY        | **ALLOW**  |      DENY       |       DENY       |     DENY     |  **ALLOW**  |
| **FACILITY ADMINISTRATION**      |                                                  |           |                    |            |                 |                  |              |             |
| `facility:update_intake`         | Toggle hospital ER capacity (Normal / Divert)    |   DENY    |        DENY        |    DENY    | **ALLOW** (Own) |       DENY       |  **ALLOW**   |  **ALLOW**  |
| `facility:update_contacts`       | Maintain direct emergency intake telephone lines |   DENY    |        DENY        |    DENY    | **ALLOW** (Own) |       DENY       |  **ALLOW**   |  **ALLOW**  |
| `pharmacy:manage_shifts`         | Publish daily rotating on-call pharmacy shifts   |   DENY    |        DENY        |    DENY    | **ALLOW** (Own) |       DENY       |  **ALLOW**   |  **ALLOW**  |
| `facility:create_delete`         | Create, modify coordinates, or remove facility   |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |  **ALLOW**   |  **ALLOW**  |
| **CLINICAL CONTENT GOVERNANCE**  |                                                  |           |                    |            |                 |                  |              |             |
| `content:draft_protocol`         | Propose revisions to first-aid instructions      |   DENY    |        DENY        |    DENY    |      DENY       |    **ALLOW**     |     DENY     |  **ALLOW**  |
| `content:signoff_publish`        | Formally approve medical guides for production   |   DENY    |        DENY        |    DENY    |      DENY       |    **ALLOW**     |     DENY     |  **ALLOW**  |
| **SYSTEM & SECURITY GOVERNANCE** |                                                  |           |                    |            |                 |                  |              |             |
| `infra:read_metrics`             | View system latencies and GIS query metrics      |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |  **ALLOW**   |  **ALLOW**  |
| `adapters:configure`             | Switch integration modes (mock/sandbox/live)     |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |  **ALLOW**   |  **ALLOW**  |
| `roles:assign_revoke`            | Manage staff accounts and assign RBAC roles      |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |     DENY     |  **ALLOW**  |
| `security:kill_switch`           | Engage emergency external dispatch kill-switch   |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |     DENY     |  **ALLOW**  |
| `audit:export_compliance`        | Generate statutory Jordan PDPL audit reports     |   DENY    |        DENY        |    DENY    |      DENY       |       DENY       |  **ALLOW**   |  **ALLOW**  |

---

## 2. Enforcement Mechanisms

1. **FastAPI Route-Level Gating**:
   Enforced via dependency injection in FastAPI:
   ```python
   dependencies=[Depends(require_roles([UserRole.DISPATCHER, UserRole.SUPER_ADMIN]))]
   ```
2. **Resource Ownership Verification**:
   Facility administrators are constrained by tenant ID matching: `facility_id == current_user.assigned_facility_id`.
3. **Hardware MFA Enforced Roles**:
   `dispatcher`, `system_admin`, and `super_admin` accounts require WebAuthn / FIDO2 hardware keys or time-based one-time password (TOTP) enforcement.
4. **Guest State Permissibility**:
   Unauthenticated guests inherit the `Citizen` role for `call:911_direct`, `facilities:read_public`, `firstaid:read_offline`, and `incident:create_request` to ensure zero friction during life-threatening crises.
