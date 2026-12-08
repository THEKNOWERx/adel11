# MED-RESCUE Deployment & Infrastructure Strategy

## Overview

This directory houses production orchestration manifests, Helm charts, and environment topologies for MED-RESCUE services.

## Production Topology

- **Edge Routing & Ingress**: Cloudflare / AWS ALB with TLS 1.3 termination, WAF, rate-limiting, and DDoS mitigation.
- **Compute Cluster**: Kubernetes (EKS / OCI / Sovereign Cloud in Jordan) running isolated namespaces for citizen workloads, responder communications, and administrative services.
- **Data Persistence**:
  - Managed PostgreSQL with PostGIS extension (Multi-AZ with encrypted automated snapshots).
  - Managed Redis Cluster for active state and geospatial caching.
- **Data Residency**: Health data must comply with Jordan Ministry of Digital Economy and Entrepreneurship (MODEE) and Jordan PDPL data localization requirements.
- **Zero Live Dispatch Safeguard**: External telecommunication or Civil Defense Directorate dispatch channels are guarded by configuration firewalls.
