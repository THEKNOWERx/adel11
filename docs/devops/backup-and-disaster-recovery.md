# MED-RESCUE Jordan: Backup & Disaster Recovery Runbook

**Business Continuity, High Availability, and Data Protection Procedures**

> **Regulatory Compliance**: Jordan Personal Data Protection Law (PDPL) No. 24 of 2023  
> **Recovery Target**: RPO $\le 1\text{ hour}$ | RTO $\le 15\text{ minutes}$  
> **Integrity Mandate**: Automated restoration verification tests executed weekly in CI/CD.

---

## 1. Disaster Recovery Objectives & SLAs

In the event of an infrastructure catastrophe, database corruption, or regional cloud disruption, the MED-RESCUE platform adheres to strict recovery bounds:

| Metric                             |         Target SLA          | Operational Implementation                                                                                                                                                              |
| :--------------------------------- | :-------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Recovery Point Objective (RPO)** |   **$\le 1\text{ hour}$**   | Continuous WAL archiving (Point-In-Time Recovery) combined with daily full backups at 02:00 Asia/Amman. Maximum data loss in a worst-case disaster is bounded to $< 60\text{ minutes}$. |
| **Recovery Time Objective (RTO)**  | **$\le 15\text{ minutes}$** | Automated container provisioning and parallel pg_restore pipeline restores full production state within 15 minutes of disaster declaration.                                             |
| **Backup Integrity Rate**          |        **$100.0\%$**        | Automated CI verification testing via `scripts/restore_test.sh` on every release.                                                                                                       |

---

## 2. Backup Architecture & Storage Lifecycle

```mermaid
graph TD
    PG["PostgreSQL 16 + PostGIS Engine"] -->|Daily 02:00 pg_dump -Fc| Raw["Compressed Dump Archive"]
    Raw -->|OpenSSL PBKDF2| Enc["AES-256-CBC Encrypted Archive"]
    Enc -->|sha256sum| Hash["SHA-256 Checksum Manifest"]

    Enc & Hash --> Local["Local Staging Volume (/var/backups)"]
    Local -->|TLS 1.3 / KMS SSE| S3_Daily["Primary Cloud Storage (Amman S3 Bucket)"]
    S3_Daily -->|Cross-Region Replication| S3_DR["Disaster Recovery Storage (Aqaba Vault Bucket)"]

    subgraph "Retention Policy"
        R1["7 Daily Backups"]
        R2["4 Weekly Backups"]
        R3["12 Monthly Backups"]
        R4["Immutable Object Lock (WORM)"]
    end
```

### 2.1 Encryption & Checksum Integrity

- Backups are encrypted before leaving the database host using **AES-256-CBC** with PBKDF2 key derivation ($100,000$ iterations).
- A corresponding `.sha256` manifest is generated for every archive to detect accidental corruption or malicious tampering.
- Backup storage buckets enforce **WORM (Write Once, Read Many) Object Lock** with compliance mode for 30 days to prevent ransomware tampering.

---

## 3. Disaster Recovery Scenarios & Action Playbooks

### Playbook DR-01: Accidental Table Drop or Data Corruption

- **Trigger**: Database administrator error, faulty migration, or partial logical table loss.
- **Recovery Procedure**:
  1. Isolate the database by pausing external writes via PgBouncer:
     ```bash
     docker exec medrescue-prod-pgbouncer pgbouncer -u pgbouncer -c "PAUSE medrescue_db;"
     ```
  2. Locate the most recent valid backup archive in `/var/backups/medrescue/`.
  3. Execute automated restoration script into a staging database to verify tables:
     ```bash
     bash scripts/restore_test.sh /var/backups/medrescue/medrescue_db_20261121_020000.dump.enc
     ```
  4. Restore missing tables or apply Point-in-Time Recovery (PITR) up to the timestamp preceding corruption:
     ```bash
     pg_restore -U medrescue_user -d medrescue_db -t <table_name> /tmp/decrypted_test_restore.dump
     ```
  5. Resume traffic via PgBouncer:
     ```bash
     docker exec medrescue-prod-pgbouncer pgbouncer -u pgbouncer -c "RESUME medrescue_db;"
     ```

---

### Playbook DR-02: Complete Data Center / Cloud Region Outage

- **Trigger**: Primary cloud data center in Amman experiences power grid or network fiber collapse.
- **Recovery Procedure**:
  1. Declare Level 1 Disaster; activate Secondary Regional Cluster (Aqaba DR Facility).
  2. Route DNS via Route53 / Cloudflare Failover from Amman IP to Aqaba IP:
     ```
     api.medrescue.jo       -> 195.229.xxx.xxx (Aqaba Cluster Ingress)
     dashboard.medrescue.jo -> 195.229.xxx.xxx (Aqaba Cluster Ingress)
     ```
  3. On the Aqaba DR cluster, retrieve latest replicated backup from the secondary vault:
     ```bash
     aws s3 sync s3://medrescue-backups-immutable-jordan-dr/daily/ /var/backups/medrescue/
     ```
  4. Spin up production stack on secondary cluster:
     ```bash
     docker compose -f infrastructure/docker/docker-compose.prod.yml up -d
     ```
  5. Decrypt and restore latest snapshot:
     ```bash
     bash scripts/restore_test.sh /var/backups/medrescue/latest.dump.enc
     ```
  6. Confirm healthchecks; notify Central Operations Dispatch of active recovery.

---

## 4. Weekly Automated Restoration Testing Verification

To ensure backups are never silently corrupt, the `scripts/restore_test.sh` utility is executed automatically in the weekly CI pipeline (`.github/workflows/security-scan.yml`).

The automated test verifies:

- [x] **File Checksum Validity**: Zero byte changes or tampering detected.
- [x] **Decryption Verification**: AES-256 key decrypts dump archive cleanly.
- [x] **PostGIS Spatial Integrity**: `ST_IsValid(geom)` returns true for 100% of healthcare facility coordinates.
- [x] **Constraint Verification**: Database check constraints (`check_incident_status`, `check_facility_jordan_coordinates`) are enforced on restored data.
