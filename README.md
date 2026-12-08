# MED-RESCUE (منصة الإسعاف والرعاية الطبية)

> **Mobile-First Medical Emergency and Healthcare Navigation Platform for Jordan**

[![CI Status](https://github.com/med-rescue/med-rescue/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
[![Security Scan](https://github.com/med-rescue/med-rescue/actions/workflows/security-scan.yml/badge.svg)](.github/workflows/security-scan.yml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Mode-blue.svg)](tsconfig.base.json)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.12+-green.svg)](backend/)
[![PostGIS](https://img.shields.io/badge/Geo-PostgreSQL%20%2B%20PostGIS-blue.svg)](infrastructure/docker/)

---

## 1. Project Overview

**MED-RESCUE** is a specialized, mobile-first healthcare navigation and medical emergency support platform designed specifically for the Jordanian context. It facilitates rapid access to verified emergency facilities, on-call pharmacies, licensed medical responders, and poison/trauma guidance while adhering strictly to regional health data privacy and medical safety guardrails.

### Core Objectives

1. **Rapid Emergency Healthcare Navigation**: Geolocation-based routing to emergency departments, trauma centers, and 24/7 pharmacies across Jordan (Amman, Zarqa, Irbid, Aqaba, and governorates).
2. **Citizen Triage Support (Non-Diagnostic)**: Protocolized first-aid guides and safety navigation without automated diagnostic claims.
3. **Authorized First Responder Coordination**: Secure channel for accredited first responders and ambulance dispatchers.
4. **Bilingual Accessibility**: Full, first-class localization for Arabic (Jordanian context) and English.

---

## 2. Mandatory Medical & Safety Disclaimers

> [!CAUTION]
> **CRITICAL MEDICAL SAFETY POLICY**:
>
> - **NOT A REPLACEMENT FOR 911**: MED-RESCUE is an auxiliary healthcare navigation and informational tool. In life-threatening emergencies, citizens must directly contact Jordan's National Emergency Call Center (**911**).
> - **NO AUTOMATED DIAGNOSIS**: This software does not provide medical diagnoses, treatment prescriptions, or definitive medical opinions.
> - **ZERO MOCK DISPATCH IN PRODUCTION**: Emergency dispatch interfaces must never send unverified or simulated alerts to real-world emergency dispatch centers (Civil Defense Directorate / CDD).
> - **DATA PRIVACY**: Healthcare information is classified as sensitive personal data under Jordan's Personal Data Protection Law (PDPL). Strict least-privilege access and data minimization are enforced.

---

## 3. Monorepo Architecture

The repository is structured as a unified monorepo containing all mobile applications, web dashboards, backend services, shared libraries, and infrastructure configurations:

```
MED-RESCUE/
├── apps/
│   ├── citizen-mobile/       # React Native / Expo app for Jordanian citizens
│   ├── responder-mobile/     # React Native / Expo app for accredited responders
│   └── admin-dashboard/      # Next.js web portal for medical administrators & dispatch monitors
├── backend/
│   ├── app/                  # FastAPI core application (clean architecture)
│   ├── tests/                # Pytest unit and integration test suite
│   └── migrations/           # Alembic database schema migrations
├── packages/
│   ├── shared-types/         # Cross-platform TypeScript type definitions
│   ├── api-client/           # Typed API client library for frontend applications
│   ├── design-tokens/        # Medical/emergency design tokens (high contrast, accessibility)
│   └── validation/           # Universal schema validation rules (Zod)
├── infrastructure/
│   ├── docker/               # Local and staging Docker Compose environments
│   └── deployment/           # Production infrastructure definitions and topologies
├── docs/
│   ├── architecture/         # System architecture documents and ADRs
│   ├── product/              # Product requirements, personas, and Jordan context
│   ├── security/             # Threat models, data classification, and incident response
│   ├── medical-safety/       # Clinical safety charter and validation protocols
│   ├── api/                  # API standards, error envelopes, and contracts
│   └── development/          # Developer onboarding, tooling, and conventions
├── scripts/                  # Cross-platform automation scripts (POSIX & PowerShell)
├── .github/
│   └── workflows/            # GitHub Actions CI/CD and security scanners
├── .gitignore                # Multi-stack ignore rules
├── .env.example              # Centralized environment variable template
├── tsconfig.base.json        # Base strict TypeScript configuration
└── README.md                 # Primary project documentation
```

---

## 4. Technology Stack Standards

| Domain               | Technology                                         | Justification                                                                            |
| :------------------- | :------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| **Mobile Apps**      | React Native, Expo SDK, Expo Router, TypeScript    | Fast cross-platform release (iOS/Android) with native map rendering and offline support. |
| **Web Admin**        | Next.js (App Router), TypeScript, Tailwind CSS     | High-performance dashboard with server-side rendering and RBAC access control.           |
| **Backend API**      | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 | Async high-concurrency API with rigorous data validation and OpenAPI schema generation.  |
| **Database & GIS**   | PostgreSQL 16 + PostGIS                            | Enterprise-grade spatial indexing and geographic queries for proximity lookups.          |
| **Caching & Queue**  | Redis 7                                            | Sub-millisecond session caching and spatial query result memoization.                    |
| **Shared Libraries** | TypeScript Packages (npm workspaces)               | Shared models, API contracts, design tokens, and validation schemas across apps.         |
| **Infrastructure**   | Docker, Docker Compose, GitHub Actions             | Reproducible, isolated environments across dev, CI, and staging.                         |

---

## 5. Getting Started (Foundation Phase)

### Prerequisites

- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **Python**: `3.12.x` or `3.13.x` / `3.14.x`
- **Docker & Docker Compose**: For local PostgreSQL/PostGIS and Redis services
- **Git**: `2.40+`

### Step 1: Clone and Configure Environment

```bash
# Clone the repository
git clone https://github.com/med-rescue/med-rescue.git
cd med-rescue

# Initialize local environment variables from template
cp .env.example .env
```

### Step 2: Install Node Dependencies

```bash
# Install workspace dependencies
npm install
```

### Step 3: Set Up Python Backend

```bash
cd backend
python -m venv .venv

# On Linux/macOS:
source .venv/bin/activate
# On Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements-dev.txt
cd ..
```

### Step 4: Start Local Infrastructure (Docker)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

### Step 5: Verify Foundation

```bash
# Run type checking across all workspace packages
npm run typecheck

# Run backend type checking and linting
cd backend
ruff check .
mypy app
cd ..
```

---

## 6. Development Conventions & Policies

Before submitting code, ensure compliance with project policies:

- **Architecture Decisions**: Consult [ADR Index](docs/architecture/decisions/README.md).
- **Naming & Coding Standards**: Follow [Conventions Guide](docs/architecture/conventions.md).
- **Git & Commit Guidelines**: Follow [Git Workflow & Commit Guidelines](docs/development/git-workflow.md).
- **Medical Safety Rules**: Follow [Medical Safety Charter](docs/medical-safety/safety-charter.md).
- **Security Policy**: Read [SECURITY.md](SECURITY.md).

---

## 7. Status & Phase Disclaimer

> **CURRENT STATUS: FOUNDATION ONLY**  
> This repository is in the foundational scaffolding phase. No clinical business logic, live dispatch routes, or real citizen health records are contained in this release. All future features will undergo clinical safety review before merging.
