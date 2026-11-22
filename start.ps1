# MED-RESCUE Unified Launcher (PowerShell)
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  MED-RESCUE - Unified Application Launcher (Windows)" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$root = $PSScriptRoot

# 1. Check if node_modules or required dependencies exist; if not, perform automated install
if ((-not (Test-Path "$root\node_modules")) -or (-not (Test-Path "$root\node_modules\expo-asset")) -or (-not (Test-Path "$root\node_modules\query-string"))) {
    Write-Host "==> Updating / installing required packages (npm install)..." -ForegroundColor Yellow
    Write-Host "    Please wait a few seconds..." -ForegroundColor Gray
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to install npm dependencies. Please check your internet connection."
        Exit $LASTEXITCODE
    }
    Write-Host "==> Dependencies installed successfully!" -ForegroundColor Green
    Write-Host ""
}

Write-Host "==> Starting Backend API (Port 8000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

Write-Host "==> Starting Admin Operations Dashboard (Port 3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; npm run dev --workspace=@med-rescue/admin-dashboard"

Write-Host "==> Starting Citizen Mobile Application (Expo)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; npm run start --workspace=@med-rescue/citizen-mobile"

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host " All services launched successfully in their own windows!" -ForegroundColor Green
Write-Host " - Backend API:      http://localhost:8000/docs" -ForegroundColor Yellow
Write-Host " - Admin Dashboard:  http://localhost:3000" -ForegroundColor Yellow
Write-Host " - Citizen App:      Scan the QR code in the Expo window using Expo Go (Phone)" -ForegroundColor Yellow
Write-Host "                     or press 'a' for Android Emulator / 'w' for Web." -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan
