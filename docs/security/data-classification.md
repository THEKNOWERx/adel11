# Healthcare Data Classification & Governance

In compliance with the **Jordan Personal Data Protection Law (PDPL)**, all data processed by MED-RESCUE is classified into four distinct security tiers:

## Tier 1: Public Healthcare Data (Unrestricted)

- **Description**: Publicly accessible healthcare facility directory information.
- **Examples**: Hospital names, emergency department phone numbers, street addresses, opening hours, general first-aid guidance approved by MoH.
- **Handling**: Cached openly via CDN and Redis; publicly readable without authentication.

## Tier 2: Operational Data (Internal)

- **Description**: Non-confidential platform telemetry and aggregate metrics.
- **Examples**: System uptime statistics, aggregate navigation search volumes per governorate, server latency.
- **Handling**: Restricted to authenticated staff and automated monitoring agents.

## Tier 3: Sensitive Operational Data (Restricted)

- **Description**: Identifiable credentials and licensing records of responders and medical personnel.
- **Examples**: Medical syndicate registration numbers, national identity numbers of paramedics, phone numbers, administrative audit logs.
- **Handling**: Encrypted at rest (AES-256), access strictly audited via RBAC, masked in application logs.

## Tier 4: Personal Health & Telemetry Data (Strictly Confidential / High Impact)

- **Description**: Citizen real-time coordinates, emergency search timestamps, and reported situational descriptions.
- **Examples**: Precise GPS coordinates during emergency navigation, call timestamps.
- **Handling**:
  - Strictly ephemeral: live coordinates stored with 15-minute TTL in Redis.
  - No persistent retention of historical location paths without explicit citizen consent.
  - Zero third-party analytics trackers (e.g. Google Analytics / Meta Pixel) permitted on emergency screens.
