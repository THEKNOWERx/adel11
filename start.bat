@echo off
title MED-RESCUE Platform Launcher
echo ========================================================
echo   MED-RESCUE - Unified Application Launcher
echo ========================================================
echo.

if not exist "node_modules\query-string\" (
    echo Updating and installing required packages (npm install)...
    echo Please wait a few moments...
    call npm install
    if errorlevel 1 (
        echo Failed to install dependencies. Check your internet connection.
        pause
        exit /b 1
    )
    echo Dependencies updated successfully!
    echo.
)

echo Starting Backend API (Port 8000)...
start "MED-RESCUE Backend API" cmd /k "cd backend && python -m uvicorn app.main:app --reload --port 8000"

echo Starting Admin Operations Dashboard (Port 3000)...
start "MED-RESCUE Admin Dashboard" cmd /k "npm run dev --workspace=@med-rescue/admin-dashboard"

echo Starting Citizen Mobile Application (Expo)...
start "MED-RESCUE Citizen Mobile" cmd /k "npm run start --workspace=@med-rescue/citizen-mobile"

echo.
echo ========================================================
echo All services launched in separate windows!
echo - Backend API & Docs: http://localhost:8000/docs
echo - Admin Dashboard:   http://localhost:3000
echo - Mobile App:        Scan the QR code in the Expo window
echo                      or press 'w' for web preview.
echo ========================================================
pause
