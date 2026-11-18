#!/usr/bin/env bash
set -euo pipefail

echo "=========================================================="
echo " MED-RESCUE - Foundation Verification (POSIX)"
echo "=========================================================="

ERRORS=0

echo "==> Checking required files and structure..."
REQUIRED_FILES=(
  ".gitignore"
  ".env.example"
  "README.md"
  "SECURITY.md"
  "package.json"
  "tsconfig.base.json"
  "backend/pyproject.toml"
  "backend/app/main.py"
  "backend/requirements.txt"
  "backend/requirements-dev.txt"
  "packages/shared-types/package.json"
  "packages/api-client/package.json"
  "packages/design-tokens/package.json"
  "packages/validation/package.json"
  "apps/citizen-mobile/package.json"
  "apps/responder-mobile/package.json"
  "apps/admin-dashboard/package.json"
  "infrastructure/docker/docker-compose.yml"
  "docs/architecture/decisions/README.md"
  "docs/medical-safety/safety-charter.md"
  ".github/workflows/ci.yml"
  ".github/workflows/security-scan.yml"
)

for file in "${REQUIRED_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "  [OK] $file"
  else
    echo "  [FAIL] Missing required file: $file"
    ERRORS=$((ERRORS + 1))
  fi
done

if [ $ERRORS -gt 0 ]; then
  echo "Verification failed with $ERRORS errors."
  exit 1
else
  echo "All foundation structural checks passed successfully."
fi
