$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"
$python = Join-Path $projectRoot ".venv\Scripts\python.exe"
$shell = if ($PSVersionTable.PSEdition -eq "Core") {
    Join-Path $PSHOME "pwsh.exe"
} else {
    Join-Path $PSHOME "powershell.exe"
}

if (-not (Test-Path -LiteralPath $python)) {
    throw "Python virtual environment not found: $python"
}

if (-not (Test-Path -LiteralPath $frontendDir)) {
    throw "Frontend directory not found: $frontendDir"
}

function Get-FrontendCommand {
    param(
        [Parameter(Mandatory)]
        [string] $WorkingDirectory
    )

    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) {
        throw "Node.js was not found. Install Node.js or make sure node.exe is on PATH."
    }

    $viteEntry = Join-Path $WorkingDirectory "node_modules\vite\bin\vite.js"
    if (-not (Test-Path -LiteralPath $viteEntry)) {
        throw "Frontend dependencies are missing. Run 'pnpm install' in frontend first."
    }

    return @"
Set-Location '$WorkingDirectory'
& '$($node.Source)' '$viteEntry'
"@
}

$backendCommand = @"
Set-Location '$backendDir'
& '$python' -m uvicorn app.main:app --reload
"@

$frontendCommand = Get-FrontendCommand -WorkingDirectory $frontendDir

Start-Process -FilePath $shell -ArgumentList @("-NoLogo", "-NoExit", "-Command", $backendCommand) | Out-Null
Start-Process -FilePath $shell -ArgumentList @("-NoLogo", "-NoExit", "-Command", $frontendCommand) | Out-Null

Write-Host "Started backend and frontend in separate PowerShell windows."
Write-Host "Backend health: http://localhost:8000/api/health"
Write-Host "Frontend: http://localhost:5173"