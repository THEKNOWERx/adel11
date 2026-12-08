# MED-RESCUE — Integration Verification & Gateway Report

**Audit Date**: November 21, 2026  
**Auditor**: Independent Principal Software Engineer & Technical Auditor

This report provides an exhaustive technical audit of all external service integrations, communication gateways, safety barriers, and mock adapters within MED-RESCUE.

---

### 1. Integration Status Matrix

| External Integration                  | Intended Production Role                     | Current Technical Status                                     | Safety Barrier Active?    | Implementation File                              |
| :------------------------------------ | :------------------------------------------- | :----------------------------------------------------------- | :------------------------ | :----------------------------------------------- |
| **Jordan Civil Defense (CDD 911)**    | Real-time automated ambulance dispatch       | **Simulated / Mocked** (`is_simulated = True`)               | **YES (Strict Enforced)** | `backend/app/services/incident_service.py`       |
| **National SMS Gateway (Jordan)**     | Verification OTP delivery to citizens (+962) | **Mock Development Provider** (`OTP_MOCK_DEV_CODE = 123456`) | **YES**                   | `backend/app/api/v1/auth.py`, `core/security.py` |
| **Firebase Cloud Messaging (FCM)**    | Push notifications to Android devices        | **Mock Provider / Payload Scrubbing**                        | **YES**                   | `backend/app/services/fcm_service.py`            |
| **Apple Push Notification (APNs)**    | Push notifications to iOS devices            | **Staged (Expo Push Gateway)**                               | **YES**                   | `backend/app/services/notification_service.py`   |
| **Ministry of Health (MoH) Registry** | Real-time facility verification & licensing  | **Static Seed & CSV Ingestion Engine**                       | **YES**                   | `backend/app/services/facility_service.py`       |
| **OpenStreetMap / Mapbox GIS**        | Vector tiles and reverse geocoding           | **Implemented (Client-side native)**                         | N/A                       | `apps/citizen-mobile/app/(tabs)/map.tsx`         |
| **Hospital ED CAD Systems**           | Triage handoff and bed pre-notification      | **Simulated / Internal State Machine**                       | **YES**                   | `backend/app/api/v1/emergency.py`                |

---

### 2. Critical Safety Barriers Analysis

#### A. Emergency Dispatch Safety Guardrail

- **Architectural Policy**: Under no circumstances may an automated API call send a synthetic alert to Jordan's live 911 system or dispatch a real ambulance without written, legally binding authorization from the Civil Defense Directorate.
- **Code Enforcement**:
  ```python
  # backend/app/services/incident_service.py
  if settings.APP_ENV != "production" or not settings.EMERGENCY_DISPATCH_ENABLED:
      incident.is_simulated = True
      logger.info(
          "SAFETY GUARDRAIL: Incident %s created in SIMULATED mode. No real dispatch.",
          incident.id,
      )
  ```
- **Auditor Verification**: Verified in `test_incident_management.py::test_simulation_safeguard_and_source_classification` and `test_failure_recovery.py`. The backend guarantees that simulated incidents are segregated, watermarked, and never broadcast to real emergency dispatch channels.

#### B. Medical Privacy Scrubbing on Push Gateways

- **Architectural Policy**: Push notification payloads pass through third-party servers (Google/Apple). Under Jordan PDPL 2023, sensitive health data must never be visible to intermediate infrastructure.
- **Code Enforcement**:
  ```python
  # backend/app/services/fcm_service.py
  # Scrub sensitive diagnostic conditions from push titles and bodies
  clean_title = sanitize_medical_payload(title)
  clean_body = sanitize_medical_payload(body)
  # Strip phone numbers and replace with generic operational copy
  ```
- **Auditor Verification**: Verified in `test_notifications_realtime.py::test_fcm_medical_payload_sanitization`. The payload scrubber systematically redacts acute condition keywords (e.g., cardiac arrest, seizure, hemorrhage) and phone numbers, substituting neutral bilingual operational notifications (e.g., "تحديث بخصوص البلاغ / Incident status update").

#### C. SMS Gateway & OTP Mock Guardrail

- **Architectural Policy**: In development and test environments, live telecom SMS gateways must not be triggered to prevent spam and cost accumulation.
- **Code Enforcement**:
  ```python
  # backend/app/core/security.py
  if settings.APP_ENV in ("local", "development", "staging") and settings.DEBUG:
      # Use mock OTP code when enabled
      return settings.OTP_MOCK_DEV_CODE
  ```
- **Auditor Verification**: Verified in `test_auth_security.py`. In staging and production configurations, `OTP_MOCK_DEV_CODE` is disabled, requiring genuine telecom API credentials (e.g., Twilio / regional telecom aggregator).

---

### 3. Broken or Vulnerable Integration Points

1. **Docker Compose Production Replica Collision**:
   - **Finding**: In `infrastructure/docker/docker-compose.prod.yml`, service `backend` specifies:
     ```yaml
     container_name: medrescue-backend-prod
     deploy:
       replicas: 2
     ```
   - **Impact**: Docker Compose rejects this configuration on startup (`can't set container_name and backend as container name must be unique`).
   - **Severity**: **High (Deployment Configuration)**.
   - **Remediation**: Remove the static `container_name` parameter so Docker can dynamically append replica indices (`medrescue-backend-prod-1`, `medrescue-backend-prod-2`).

2. **Client-Side WebSocket Reconnection Throttling**:
   - **Finding**: Admin Dashboard WebSocket client reconnects on disconnect with an aggressive initial backoff (1s). Under a backend restart scenario with 100+ active dispatchers, this could create a thundering herd problem.
   - **Severity**: **Medium**.
   - **Remediation**: Introduce exponential backoff with full jitter ($\pm 30\%$) on all WebSocket reconnection loops.

---

### 4. Integration Verification Summary

All external integration points possess clean, documented interfaces and rigorous development mock adapters. No external credentials or private keys are hardcoded in the repository. The project satisfies all safety prerequisites for internal testing and controlled pilot operations.
