# MED-RESCUE Jordan: Production Deployment Guide

**Architecture, Infrastructure Provisioning, and Rollout Procedures**

> **Classification**: Production Infrastructure Engineering Runbook  
> **Target Release**: Staged Production Rollout (Hashemite Kingdom of Jordan)  
> **Safety Invariant**: Staging and pilot instances run with `is_simulated = True`. Do NOT enable physical emergency dispatch without signed bilateral protocols with the Jordan Civil Defense Directorate (CDD / 911).

---

## 1. Architectural Topology & Network Segmentation

MED-RESCUE employs a zero-trust multi-tier network topology. Internal components (PostgreSQL, Redis, and PgBouncer) have **zero public IP exposure** and are accessible only across isolated Docker overlay bridge networks:

```mermaid
graph TD
    User["Internet (Citizens, Responders, Dispatchers)"] -->|HTTPS 443 / TLS 1.3| Nginx["Nginx Reverse Proxy & WAF (Port 80/443)"]

    subgraph "Ingress Network (ingress-net)"
        Nginx -->|/api/* & /ws| Backend["FastAPI Backend Cluster (4 Gunicorn Workers)"]
        Nginx -->|/*| Dashboard["Next.js Admin Operations Dashboard"]
    end

    subgraph "Application Network (app-net)"
        Backend -->|TCP 6432| PgBouncer["PgBouncer Connection Pooler (Transaction Mode)"]
        Backend -->|TCP 6379| Redis["Redis 7 (AOF Persistence & Auth)"]
    end

    subgraph "Isolated Database Network (db-net - No Host Binding)"
        PgBouncer -->|TCP 5432| Postgres["PostgreSQL 16 + PostGIS 3.4 Engine"]
    end
```

---

## 2. Infrastructure Requirements & Sizing

### 2.1 Hardware Specification for Controlled Pilot (Single Cluster)

| Component                     | Minimum Specification | Recommended Production Cluster | Storage & Volumes             |
| :---------------------------- | :-------------------- | :----------------------------- | :---------------------------- |
| **API & Dashboard Nodes**     | 4 vCPU, 8 GB RAM      | 8 vCPU, 16 GB RAM (2 Replicas) | 50 GB NVMe SSD                |
| **Database (PostgreSQL/GIS)** | 4 vCPU, 16 GB RAM     | 8 vCPU, 32 GB RAM              | 250 GB Provisioned IOPS SSD   |
| **Redis Cache / Broker**      | 2 vCPU, 4 GB RAM      | 4 vCPU, 8 GB RAM               | 20 GB Persistent Volume (AOF) |
| **Reverse Proxy / Nginx**     | 2 vCPU, 4 GB RAM      | 4 vCPU, 8 GB RAM               | 30 GB Log Storage             |

### 2.2 Domain & DNS Routing Architecture in Jordan

- `api.medrescue.jo`: Public FastAPI REST API and WebSocket gateway.
- `dashboard.medrescue.jo`: Internal operations console for dispatchers and supervisors (protected by Cloudflare Zero Trust / IP whitelisting).
- `app.medrescue.jo`: Citizen web application and first-aid protocol portal.

---

## 3. Step-by-Step Production Deployment Procedure

### Phase 1: Server Hardening & Base Configuration

1. Provision host running Ubuntu 22.04 LTS or 24.04 LTS.
2. Configure UFW firewall rules:
   ```bash
   ufw default deny incoming
   ufw default allow outgoing
   ufw allow 22/tcp  # Restrict to Bastion / VPN IP
   ufw allow 80/tcp  # HTTP redirect & ACME
   ufw allow 443/tcp # HTTPS Production Traffic
   ufw enable
   ```
3. Verify Docker Engine and Compose v2 are installed:
   ```bash
   docker --version && docker compose version
   ```

### Phase 2: Environment Variable & Secrets Injection

1. Clone the repository into `/opt/medrescue`:
   ```bash
   git clone https://github.com/medrescue-jordan/medrescue.git /opt/medrescue
   cd /opt/medrescue
   ```
2. Inject production secrets into `/opt/medrescue/.env.production` via Secret Manager or secure pipeline:
   ```bash
   chmod 600 .env.production
   ```

### Phase 3: Automated Database Migration

Execute Alembic migrations to align database schema:

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml run --rm backend alembic upgrade head
```

### Phase 4: Container Build and Launch

Launch the complete production stack using the production compose specification:

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml up -d --build
```

### Phase 5: Automated Smoke Verification

Verify all container healthchecks are passing:

```bash
docker compose -f infrastructure/docker/docker-compose.prod.yml ps
```

Run HTTP probe checks against the local loopback:

```bash
curl -f http://127.0.0.1/health/live || exit 1
curl -f http://127.0.0.1/health/ready || exit 1
```

---

## 4. SSL/TLS Certificate Provisioning & Renewal

Production SSL/TLS certificates are managed via Let's Encrypt and Certbot with automated renewal:

```bash
# Initial certificate issuance
docker run -it --rm --name certbot \
  -v "/etc/letsencrypt:/etc/letsencrypt" \
  -v "/var/www/certbot:/var/www/certbot" \
  certbot/certbot certonly --webroot \
  -w /var/www/certbot \
  -d api.medrescue.jo -d dashboard.medrescue.jo \
  --email sysadmin@medrescue.jo --agree-tos --no-eff-email
```

Automated cron entry in `/etc/cron.d/certbot-renew`:

```cron
0 3 * * * root certbot renew --quiet --post-hook "docker exec medrescue-prod-nginx nginx -s reload"
```
