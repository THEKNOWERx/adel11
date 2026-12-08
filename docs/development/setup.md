# MED-RESCUE Development Environment Setup Guide

Follow this guide to set up your local development environment on Windows, macOS, or Linux.

---

## 1. Prerequisites Checklist

Ensure the following tools are installed on your workstation:

- **Node.js**: `v20.18+` or `v22.x` (LTS recommended)
- **npm**: `v10.x+`
- **Python**: `3.12+` (with `venv` and `pip`)
- **Docker Desktop** or **Docker Engine + Docker Compose**
- **Git**: `2.40+`

---

## 2. Step-by-Step Setup

### Step 1: Clone Repository & Configure Root

```bash
git clone https://github.com/med-rescue/med-rescue.git
cd med-rescue

# Copy global environment variables
cp .env.example .env
```

### Step 2: Install Node Workspaces

```bash
# Installs root, packages, and apps dependencies
npm install
```

### Step 3: Set Up Python Backend Virtual Environment

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment:
# On macOS / Linux:
source .venv/bin/activate
# On Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# Install runtime and dev dependencies
pip install -r requirements-dev.txt

# Copy backend environment file
cp .env.example .env

cd ..
```

### Step 4: Launch Database & Cache Services (Docker)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres redis
```

Verify PostgreSQL + PostGIS is listening on port `5432` and Redis on port `6379`.

### Step 5: Run Database Migrations

```bash
cd backend
alembic upgrade head
cd ..
```

### Step 6: Start Services

In separate terminal tabs:

**Backend API:**

```bash
cd backend
source .venv/bin/activate  # or .\.venv\Scripts\Activate.ps1 on Windows
uvicorn app.main:app --reload --port 8000
```

Open [http://localhost:8000/docs](http://localhost:8000/docs) to view OpenAPI documentation.

**Admin Dashboard:**

```bash
npm run dev --workspace=@med-rescue/admin-dashboard
```

Open [http://localhost:3000](http://localhost:3000).

**Citizen Mobile App:**

```bash
npm run start --workspace=@med-rescue/citizen-mobile
```

---

## 3. Automated Foundation Verification

You can execute automated verification scripts provided in the `scripts/` directory:

- Linux / macOS: `./scripts/verify-foundation.sh`
- Windows: `.\scripts\verify-foundation.ps1`
