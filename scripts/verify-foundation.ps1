# PowerShell Foundation Verification Script for MED-RESCUE
$ErrorActionPreference = "Continue"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " MED-RESCUE - Foundation Verification (PowerShell)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$ErrorsCount = 0

$RequiredFiles = @(
  ".gitignore",
  ".env.example",
  "README.md",
  "SECURITY.md",
  "package.json",
  "tsconfig.base.json",
  ".prettierrc.json",
  "backend\pyproject.toml",
  "backend\app\main.py",
  "backend\requirements.txt",
  "backend\requirements-dev.txt",
  "packages\shared-types\package.json",
  "packages\api-client\package.json",
  "packages\design-tokens\package.json",
  "packages\validation\package.json",
  "apps\citizen-mobile\package.json",
  "apps\responder-mobile\package.json",
  "apps\admin-dashboard\package.json",
  "infrastructure\docker\docker-compose.yml",
  "docs\architecture\decisions\README.md",
  "docs\medical-safety\safety-charter.md",
  ".github\workflows\ci.yml",
  ".github\workflows\security-scan.yml"
)

Write-Host "==> Checking required files and structure..." -ForegroundColor Green
foreach ($file in $RequiredFiles) {
    if (Test-Path $file) {
        Write-Host "  [OK] $file" -ForegroundColor Gray
    } else {
        Write-Host "  [FAIL] Missing required file: $file" -ForegroundColor Red
        $ErrorsCount++
    }
}

if ($ErrorsCount -gt 0) {
    Write-Host "`nVerification failed with $ErrorsCount missing files." -ForegroundColor Red
    exit 1
} else {
    Write-Host "`nAll foundation structural checks passed successfully!" -ForegroundColor Green
    exit 0
}
