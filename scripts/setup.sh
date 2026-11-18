#!/usr/bin/env bash
set -euo pipefail

echo "=========================================================="
echo " MED-RESCUE Monorepo - Developer Environment Setup (POSIX)"
echo "=========================================================="

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo >&2 "Error: node is required. Aborting."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo >&2 "Error: npm is required. Aborting."; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo >&2 "Error: python3 is required. Aborting."; exit 1; }

echo "==> Configuring environment variables..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created root .env from template."
fi

if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "Created backend/.env from template."
fi

echo "==> Installing Node workspace dependencies..."
npm install

echo "==> Setting up Python virtual environment for backend..."
cd backend
if [ ! -d .venv ]; then
  python3 -m venv .venv
  echo "Created backend/.venv."
fi

# shellcheck source=/dev/null
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements-dev.txt
cd ..

echo "=========================================================="
echo " Setup complete! Next steps:"
echo " 1. Start Docker: docker compose -f infrastructure/docker/docker-compose.yml up -d postgres redis"
echo " 2. Run backend:  cd backend && source .venv/bin/activate && uvicorn app.main:app --reload"
echo " 3. Run admin:    npm run dev --workspace=@med-rescue/admin-dashboard"
echo " 4. Run mobile:   npm run start --workspace=@med-rescue/citizen-mobile"
echo "=========================================================="
