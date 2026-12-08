# MED-RESCUE Threat Model & Security Posture

## 1. Threat Landscape

Given MED-RESCUE's role in public safety and healthcare navigation, threat actors may include:

- Malicious actors seeking to disrupt emergency coordination (DDoS / Availability threats).
- Attackers attempting to spoof emergency dispatch messages (Integrity threats).
- PII harvesters attempting to extract citizen health queries or geolocation traces (Confidentiality threats).
- Unauthorized individuals attempting to pose as certified medical responders (Impersonation threats).

## 2. STRIDE Assessment & Mitigations

| Threat Category            | Potential Attack Vector                                          | Platform Mitigation                                                                          |
| :------------------------- | :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **Spoofing**               | Forged responder identity or fake dispatch notification          | Mutual TLS, asymmetric JWT signing, MoH registry license verification.                       |
| **Tampering**              | Modifying facility status, capacity, or phone numbers in transit | HTTPS / TLS 1.3 only, encrypted payload verification, strict database constraints.           |
| **Repudiation**            | Responder denying receipt of critical dispatch assignment        | Cryptographic audit logs in append-only PostgreSQL tables with correlation IDs.              |
| **Information Disclosure** | Intercepting citizen location or emergency search query          | Ephemeral Redis coordinates, zero plaintext storage, TLS encryption.                         |
| **Denial of Service**      | Flooding emergency navigation APIs during a major crisis         | Cloudflare DDoS protection, IP rate limiting, distributed caching of facility data in Redis. |
| **Elevation of Privilege** | Citizen account accessing dispatcher or admin control panels     | Role-Based Access Control (RBAC) enforced at FastAPI middleware and database row level.      |
