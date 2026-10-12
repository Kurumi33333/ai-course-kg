$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$python = Join-Path $projectRoot ".venv\Scripts\python.exe"
$frontend = Join-Path $projectRoot "frontend"

if (-not (Test-Path -LiteralPath $python)) {
    throw "Python virtual environment not found: $python"
}

function Invoke-Checked {
    param(
        [Parameter(Mandatory)]
        [string] $Label,
        [Parameter(Mandatory)]
        [scriptblock] $Command
    )

    Write-Host "==> $Label"
    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "$Label failed with exit code $LASTEXITCODE"
    }
}

Push-Location $projectRoot
try {
    Invoke-Checked "Ruff lint" { & $python -m ruff check backend }
    Invoke-Checked "Ruff format" { & $python -m ruff format --check backend }
    Invoke-Checked "Backend architecture check" { & $python backend\scripts\check_architecture.py }
    Invoke-Checked "Pyright" { & $python -m pyright }
    Invoke-Checked "Backend tests" { & $python -m pytest }
    Invoke-Checked "Backend bytecode compile" { & $python -m compileall -q backend\app }
    Invoke-Checked "Frontend tests" { pnpm --dir $frontend test:run }
    Invoke-Checked "Dependency security regression" { pnpm --dir $frontend test:security }
    Invoke-Checked "Frontend lint" { pnpm --dir $frontend lint }
    Invoke-Checked "Frontend style lint" { pnpm --dir $frontend lint:styles }
    Invoke-Checked "Frontend CSS token check" { pnpm --dir $frontend check:tokens }
    Invoke-Checked "Frontend architecture check" { pnpm --dir $frontend check:architecture }
    Invoke-Checked "Frontend API type sync" { pnpm --dir $frontend check:api-types }
    Invoke-Checked "Frontend type-check and build" { pnpm --dir $frontend build }
}
finally {
    Pop-Location
}
