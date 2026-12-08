# MED-RESCUE Jordan: Environment Configuration & Secret Management

**Environment Isolation, Parameter Matrix, and Key Rotation Policies**

> **Regulatory Compliance**: Jordan Personal Data Protection Law (PDPL) No. 24 of 2023  
> **Security Mandate**: Zero secrets committed to git. Complete separation of Dev, Staging, and Production.

---

## 1. Environment Separation Strategy

MED-RESCUE enforces three strictly isolated operational tiers:

```mermaid
graph LR
    Dev["Development (Local)"] -->|Feature Branch PR| Staging["Staging (Testing Cluster)"]
    Staging -->|Approved Release Tag| Prod["Production (Pilot Cluster)"]

    subgraph "Dev Environment"
        Dev1["Local SQLite / Docker PostGIS"]
        Dev2["Mocked Carrier Transport"]
        Dev3["is_simulated = True"]
    end

    subgraph "Staging Environment"
        Stg1["Persistent Cloud PostGIS"]
        Stg2["FCM Sandbox Testing"]
        Stg3["Synthetic UAT Traffic"]
        Stg4["is_simulated = True"]
    end

    subgraph "Production Environment"
        Prd1["High-Availability Clustered PostGIS"]
        Prd2["Production FCM Gateway"]
        Prd3["Controlled Regional Pilot"]
        Prd4["is_simulated = True (Pilot)"]
    end
```

---

## 2. Configuration Parameter Matrix

| Parameter Key                | Development Default              | Staging Target                   | Production Configuration          | Security Classification   |
| :--------------------------- | :------------------------------- | :------------------------------- | :-------------------------------- | :------------------------ |
| `NODE_ENV`                   | `development`                    | `production`                     | `production`                      | Public Config             |
| `APP_ENV`                    | `local`                          | `staging`                        | `production`                      | Public Config             |
| `DEBUG`                      | `true`                           | `false`                          | `false`                           | Security Sensitive        |
| `LOG_LEVEL`                  | `DEBUG`                          | `INFO`                           | `WARN` / `INFO`                   | Public Config             |
| `DATABASE_URL`               | `postgresql://...localhost:5432` | Remote RDS Staging               | `postgresql://...pgbouncer:6432`  | **Confidential Secret**   |
| `JWT_SECRET_KEY`             | `dev_insecure_jwt_secret...`     | Injected Vault Key               | Injected KMS Secret (256-bit)     | **Critical Secret**       |
| `REDIS_PASSWORD`             | `medrescue_redis_dev...`         | Injected Secret                  | Injected Vault Secret             | **Confidential Secret**   |
| `BACKUP_ENCRYPTION_KEY`      | `dev_insecure_backup...`         | Staging Key                      | HSM / KMS Master Key              | **Critical Secret**       |
| `FCM_CREDENTIALS_PATH`       | Mocked (`SIMULATE=true`)         | Sandbox Service Account          | Secure Vault Mount `/etc/secrets` | **Critical Secret**       |
| `EMERGENCY_DISPATCH_ENABLED` | `false`                          | `false`                          | `false` (Gated for Pilot)         | **Life-Safety Guardrail** |
| `CITIZEN_APP_ID`             | `jo.medrescue.citizen`           | `jo.medrescue.citizen.staging`   | `jo.medrescue.citizen`            | Public Identifier         |
| `RESPONDER_APP_ID`           | `jo.medrescue.responder`         | `jo.medrescue.responder.staging` | `jo.medrescue.responder`          | Public Identifier         |

---

## 3. Secret Injection & Storage Architecture

### 3.1 Local Development

- Secrets are stored in a local `.env` file created from `.env.example`.
- `.env` is explicitly ignored by `.gitignore` and enforced by pre-commit hooks.

### 3.2 Continuous Integration & Staging

- Secrets are stored in **GitHub Repository Secrets** with environment-level access controls:
  - `STAGING_DATABASE_URL`
  - `STAGING_SSH_KEY`
  - `FCM_SERVICE_ACCOUNT_JSON`
  - `CITIZEN_ANDROID_KEYSTORE_B64`
  - `RESPONDER_ANDROID_KEYSTORE_B64`

### 3.3 Production Hosting

- Secrets are stored in a dedicated Secret Manager (AWS Secrets Manager / HashiCorp Vault) and mounted into the container runtime as environment variables or memory-only tmpfs files.
- Production database passwords and encryption keys are strictly restricted to the authorized DevOps lead.

---

## 4. Key Rotation Protocol

All cryptographic credentials adhere to a mandatory scheduled rotation lifecycle:

| Secret Category           | Rotation Interval | Rotation Procedure                                                                                                                                   | Zero-Downtime Strategy                  |
| :------------------------ | :---------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------- |
| **JWT Signing Key**       |      90 days      | Generate new key; configure backend to verify tokens signed by both old and new keys for a 24-hour grace window, then sign exclusively with new key. | Dual-key verification in `security.py`. |
| **Database Passwords**    |      90 days      | Create new role credential in PostgreSQL; update PgBouncer pooler configuration; reload PgBouncer with `pgbouncer -R`; drop old role.                | PgBouncer online reload (`RELOAD;`).    |
| **Backup Encryption Key** |     180 days      | Update backup script with new AES-256 key; previous archives retain their historical decryption keys in offline vault.                               | Key versioning tag in backup filename.  |
| **FCM Service Account**   |     365 days      | Generate new Google Cloud service account key; replace mounted JSON; restart background worker.                                                      | Google Cloud multi-key support.         |
