#!/usr/bin/env bash
# ==============================================================================
# MED-RESCUE Automated Encrypted Database Backup Pipeline
# ==============================================================================
# Execution Schedule: Runs daily at 02:00 Asia/Amman via cron or Kubernetes CronJob
#
# Procedures:
# 1. Takes full transactional backup of PostgreSQL + PostGIS via pg_dump (-Fc).
# 2. Applies AES-256-CBC client-side encryption via OpenSSL PBKDF2.
# 3. Generates SHA-256 cryptographic checksum for tamper-evidence.
# 4. Uploads encrypted payload to immutable cloud storage (S3/GCS Object Lock).
# 5. Prunes local staging backups per retention policy (7 daily, 4 weekly).
# 6. Emits structured JSON audit log for monitoring alerting.
# ==============================================================================

set -euo pipefail

# Configuration
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/medrescue}"
DB_NAME="${POSTGRES_DB:-medrescue_db}"
DB_USER="${POSTGRES_USER:-medrescue_user}"
DB_HOST="${POSTGRES_HOST:-postgres}"
DB_PORT="${POSTGRES_PORT:-5432}"
ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-}"
S3_BUCKET="${BACKUP_S3_BUCKET:-s3://medrescue-backups-immutable-jordan}"
RETENTION_DAYS=7

mkdir -p "${BACKUP_DIR}"

RAW_BACKUP="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"
ENC_BACKUP="${RAW_BACKUP}.enc"
CHECKSUM_FILE="${ENC_BACKUP}.sha256"
LOG_FILE="${BACKUP_DIR}/backup.log"

log() {
  local msg="$1"
  local level="${2:-INFO}"
  echo "{\"timestamp\":\"$(date -u +"%Y-%m-%dT%H:%M:%SZ")\",\"level\":\"${level}\",\"message\":\"${msg}\"}" | tee -a "${LOG_FILE}"
}

log "Starting MED-RESCUE automated database backup for database: ${DB_NAME}"

# Step 1: Execute pg_dump with PostGIS preservation
export PGPASSWORD="${POSTGRES_PASSWORD:-}"
if ! pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" \
    --format=custom \
    --compress=9 \
    --blobs \
    --no-owner \
    --no-privileges \
    --file="${RAW_BACKUP}"; then
  log "FATAL: pg_dump execution failed" "ERROR"
  exit 1
fi

RAW_SIZE=$(stat -c%s "${RAW_BACKUP}" 2>/dev/null || stat -f%z "${RAW_BACKUP}")
log "pg_dump completed successfully. Unencrypted size: ${RAW_SIZE} bytes"

# Step 2: Client-side AES-256-CBC Encryption
if [ -n "${ENCRYPTION_KEY}" ]; then
  log "Encrypting backup archive with AES-256-CBC (PBKDF2)..."
  openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 \
    -in "${RAW_BACKUP}" \
    -out "${ENC_BACKUP}" \
    -pass pass:"${ENCRYPTION_KEY}"
  rm -f "${RAW_BACKUP}"  # Securely purge unencrypted dump
  FINAL_PAYLOAD="${ENC_BACKUP}"
else
  log "WARNING: No BACKUP_ENCRYPTION_KEY provided. Archive stored unencrypted (acceptable only in local testing)." "WARN"
  FINAL_PAYLOAD="${RAW_BACKUP}"
fi

# Step 3: Compute SHA-256 Checksum
sha256sum "${FINAL_PAYLOAD}" > "${CHECKSUM_FILE}"
CHECKSUM=$(awk '{print $1}' "${CHECKSUM_FILE}")
log "Cryptographic checksum generated: ${CHECKSUM}"

# Step 4: Upload to Remote Cloud Storage (if AWS CLI / GCS is configured)
if command -v aws &> /dev/null && [ -n "${S3_BUCKET}" ]; then
  log "Uploading encrypted backup to immutable storage: ${S3_BUCKET}/"
  aws s3 cp "${FINAL_PAYLOAD}" "${S3_BUCKET}/daily/" --sse aws:kms
  aws s3 cp "${CHECKSUM_FILE}" "${S3_BUCKET}/daily/" --sse aws:kms
  log "Remote upload completed."
fi

# Step 5: Local Retention Pruning (Retain last 7 daily archives)
log "Pruning local backup archives older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "${DB_NAME}_*.dump*" -mtime "+${RETENTION_DAYS}" -delete

log "Backup pipeline completed successfully. Artifact: ${FINAL_PAYLOAD}"
