# ADR-0003: Jordan Personal Data Protection Law (PDPL) & Healthcare Data Privacy

- **Status**: Accepted
- **Date**: 2026-11-18
- **Context**:
  Healthcare data, user location coordinates, and responder contact details represent sensitive personal data under Jordan's Personal Data Protection Law No. 24 of 2023 (PDPL) and international health confidentiality principles. Non-compliance risks legal liabilities and citizen trust erosion.

- **Decision**:
  1. **Data Minimization**: Collect only coordinates and situational indicators strictly necessary for navigation or responder dispatch.
  2. **Transient Location Telemetry**: Citizen live coordinates are stored in Redis with short TTLs and purged upon session termination.
  3. **Encryption**: AES-256 for persistent database storage; TLS 1.3 for all in-transit traffic.
  4. **Audit Logging**: Immutable audit trails for all administrative access to responder credentials and facility status updates.
  5. **Data Residency**: Production databases must be provisioned within sovereign cloud regions or compliant national hosting providers in Jordan.

- **Consequences**:
  - Full compliance with Jordan PDPL legal requirements.
  - Mitigated breach blast radius via zero long-term retention of unneeded location histories.
