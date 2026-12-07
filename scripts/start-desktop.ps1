$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$desktopPath = Join-Path $repoRoot "apps/desktop"

function Require-Command([string]$Name, [string]$InstallHint) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        Write-Host "[Kerno] Missing prerequisite: $Name" -ForegroundColor Red
        Write-Host $InstallHint -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""
Write-Host "  KERNO DESKTOP — LOCAL DEVELOPMENT" -ForegroundColor Cyan
Write-Host "  ---------------------------------" -ForegroundColor DarkGray

Require-Command "node" "Install Node.js 22 LTS or newer: https://nodejs.org/"
Require-Command "npm" "Install Node.js with npm included: https://nodejs.org/"
Require-Command "cargo" "Install Rust using rustup: https://rustup.rs/"

$nodeVersion = (& node --version).Trim()
$rustVersion = (& rustc --version).Trim()
Write-Host "[OK] $nodeVersion"
Write-Host "[OK] $rustVersion"

if (-not (Test-Path (Join-Path $desktopPath "package.json"))) {
    throw "Desktop workspace not found at $desktopPath"
}

Push-Location $desktopPath
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "[Kerno] Installing Desktop dependencies..." -ForegroundColor Cyan
        npm install
        if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
    }

    Write-Host "[Kerno] Starting Tauri development mode..." -ForegroundColor Green
    Write-Host "[Kerno] Keep this terminal open while the Desktop app is running." -ForegroundColor DarkGray
    npm run tauri -- dev
    if ($LASTEXITCODE -ne 0) { throw "Tauri development process exited with an error." }
}
finally {
    Pop-Location
}
