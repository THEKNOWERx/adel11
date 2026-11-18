# PowerShell Developer Environment Setup for MED-RESCUE (Windows)
$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " MED-RESCUE Monorepo - Developer Environment Setup (PowerShell)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Verify Prerequisites
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Error: Node.js is required but not installed."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Error "Error: npm is required but not installed."
}
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "Error: Python is required but not installed."
}

Write-Host "==> Configuring environment files..." -ForegroundColor Green
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created root .env from template." -ForegroundColor Yellow
}
if (-not (Test-Path "backend\.env")) {
    Copy-Item "backend\.env.example" "backend\.env"
    Write-Host "Created backend\.env from template." -ForegroundColor Yellow
}

Write-Host "==> Installing Node workspace dependencies..." -ForegroundColor Green
npm install

Write-Host "==> Setting up Python virtual environment in backend..." -ForegroundColor Green
Set-Location backend
if (-not (Test-Path ".venv")) {
    python -m venv .venv
    Write-Host "Created backend\.venv." -ForegroundColor Yellow
}

& ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
& ".\.venv\Scripts\pip.exe" install -r requirements-dev.txt
Set-Location ..

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Setup complete! Next steps:" -ForegroundColor Green
Write-Host " 1. Start Docker: docker compose -f infrastructure/docker/docker-compose.yml up -d postgres redis"
Write-Host " 2. Run backend:  cd backend; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --reload"
Write-Host " 3. Run admin:    npm run dev --workspace=@med-rescue/admin-dashboard"
Write-Host " 4. Run mobile:   npm run start --workspace=@med-rescue/citizen-mobile"
Write-Host "==========================================================" -ForegroundColor Cyan
