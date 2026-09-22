$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend"
$python = Join-Path $projectRoot ".venv\Scripts\python.exe"

if (-not (Test-Path -LiteralPath $python)) {
    throw "Python virtual environment not found: $python"
}

Push-Location $backendDir
try {
    & $python scripts_create_admin.py
    if ($LASTEXITCODE -ne 0) {
        throw "Default admin initialization failed with exit code $LASTEXITCODE"
    }

    & $python scripts_create_test_user.py
    if ($LASTEXITCODE -ne 0) {
        throw "Local QA user initialization failed with exit code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}

Write-Host "Local accounts are ready for browser acceptance."
