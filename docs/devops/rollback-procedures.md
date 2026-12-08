# MED-RESCUE Jordan: Deployment Rollback Playbooks

**Automated Recovery Procedures, Database Migration Reversion, and Traffic Shifting**

> **Classification**: Mission-Critical Reliability Standard  
> **Target Rollback Latency**: Application Rollback $< 60\text{ seconds}$ | Database Rollback $< 5\text{ minutes}$  
> **Safety Invariant**: When an automated smoke test fails during deployment, rollback triggers automatically with zero human delay.

---

## 1. Rollback Decision Framework & Automated Triggers

```mermaid
graph TD
    Deploy["Deploy New Release"] --> Probe["Automated Post-Deployment Smoke Probes"]
    Probe -->|HTTP 200 on /health/live & /health/ready| Success["Deployment Confirmed"]
    Probe -->|HTTP 5xx / Timeout / CrashLoop| AutoRollback["TRIGGER AUTOMATED ROLLBACK (< 60s)"]

    AutoRollback --> RB1["1. Revert Nginx Upstream to Previous Container"]
    AutoRollback --> RB2["2. Check Database Schema Version (Alembic)"]
    AutoRollback --> RB3["3. Post Alert to PagerDuty & Operations Bridge"]
```

### 1.1 Automated Rollback Conditions (Zero-Human Delay)

1. **Liveness Probe Failure**: Container `/health/live` fails 3 consecutive checks ($> 15\text{s}$).
2. **Elevated 5xx Rate**: 5xx HTTP response errors exceed $1.0\%$ of requests in the first 2 minutes following deployment.
3. **Database Connection Failure**: PgBouncer reports connection pool exhaustion or rejected handshakes immediately after container startup.

---

## 2. Playbook 1: Application Container Rollback ($< 60\text{s}$)

In the event of a faulty application build, traffic is shifted back to the previous stable release tag:

```bash
#!/usr/bin/env bash
# Quick rollback command on production host
set -euo pipefail

PREVIOUS_TAG=$(cat /opt/medrescue/deployments/PREVIOUS_STABLE_TAG)
echo "Initiating emergency container rollback to previous stable tag: ${PREVIOUS_TAG}..."

# 1. Update image tags in production compose
export BACKEND_IMAGE="ghcr.io/medrescue-jordan/backend:${PREVIOUS_TAG}"
export DASHBOARD_IMAGE="ghcr.io/medrescue-jordan/admin-dashboard:${PREVIOUS_TAG}"

# 2. Re-deploy previous stable containers
docker compose -f infrastructure/docker/docker-compose.prod.yml up -d --no-deps backend admin-dashboard

# 3. Reload Nginx reverse proxy
docker exec medrescue-prod-nginx nginx -s reload

# 4. Verify healthy rollback status
curl -f http://127.0.0.1/health/live || {
  echo "FATAL: Rollback container failed to start! Engage on-call team."
  exit 1
}

echo "Rollback to ${PREVIOUS_TAG} completed successfully."
```

---

## 3. Playbook 2: Database Migration Rollback (Alembic)

Database rollbacks require careful handling to prevent data loss. MED-RESCUE strictly enforces the **Expand/Contract** migration pattern:

### 3.1 Rules for Zero-Data-Loss Migrations

- **Never drop columns or tables in the same release as new code**. Old code must remain compatible with the database schema during a rolling deployment.
- All column additions must be nullable or have safe defaults.

### 3.2 Executing Alembic Migration Reversion:

If a schema migration introduces locking issues or crashes:

1. Verify current database revision:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.prod.yml run --rm backend alembic current
   ```
2. Revert to previous revision safely:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.prod.yml run --rm backend alembic downgrade -1
   ```
3. If an irreversible migration was applied, restore from the automated pre-deployment backup snapshot taken in Phase 2 of `deploy.yml`:
   ```bash
   bash scripts/restore_test.sh /var/backups/medrescue/pre_deploy_backup.dump.enc
   ```

---

## 4. Playbook 3: Ingress / Nginx Configuration Rollback

If a newly deployed `nginx.conf` causes SSL termination errors or routing misconfigurations:

1. Revert Nginx configuration from version control:
   ```bash
   git checkout HEAD~1 -- infrastructure/nginx/nginx.conf
   ```
2. Test configuration syntax before applying:
   ```bash
   docker exec medrescue-prod-nginx nginx -t
   ```
3. Reload Nginx without dropping existing connections:
   ```bash
   docker exec medrescue-prod-nginx nginx -s reload
   ```

---

## 5. Playbook 4: Mobile Release Halt & Phased Rollout Control

For native mobile applications released to Google Play and Apple App Store:

- **Phased Rollouts**: All production app releases use staged rollouts:
  - Day 1: $5\%$ of users
  - Day 2: $10\%$ of users
  - Day 3: $25\%$ of users
  - Day 5: $50\%$ of users
  - Day 7: $100\%$ of users
- **Halt Action**: If crash rate exceeds $0.1\%$ or critical dispatch failures occur, halt rollout immediately in Google Play Console / App Store Connect.
- **Forced Minimum Version**: Backend API enforces minimum app version check via `X-App-Version` header. If a critical mobile bug exists, backend responds with HTTP 426 Upgrade Required, guiding the user to the store update.
