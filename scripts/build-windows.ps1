# SheetForge Windows Automated Build & Packaging Script
# Generates:
# 1. SheetForge-Setup-x64.exe (NSIS Windows Installer with shortcuts & file associations)
# 2. SheetForge-Portable-x64.exe (Standalone zero-install portable executable)

Write-Host "======================================================" -ForegroundColor Green
Write-Host " Building SheetForge for Windows (x64) " -ForegroundColor Green
Write-Host "======================================================" -ForegroundColor Green

$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

# Step 1: Build Frontend Assets
Write-Host "`n[1/3] Building Web Assets with Vite..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Frontend build failed!" -ForegroundColor Red
    exit 1
}

# Step 2: Build Rust Desktop Executable & Tauri Bundle
Write-Host "`n[2/3] Compiling Native Rust Executable & Tauri Bundle..." -ForegroundColor Cyan
npx @tauri-apps/cli build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Native build failed!" -ForegroundColor Red
    exit 1
}

# Step 3: Package Release Artifacts
Write-Host "`n[3/3] Organizing Windows Installer & Portable Executables..." -ForegroundColor Cyan
$ReleaseDir = Join-Path $RootDir "release"
if (!(Test-Path $ReleaseDir)) {
    New-Item -ItemType Directory -Path $ReleaseDir | Out-Null
}

$BundleDir = Join-Path $RootDir "src-tauri\target\release\bundle\nsis"
$TargetExe = Join-Path $RootDir "src-tauri\target\release\SheetForge.exe"
if (!(Test-Path $TargetExe)) {
    $TargetExe = Join-Path $RootDir "src-tauri\target\release\app.exe"
}

# Copy Installer if created
$Installer = Get-ChildItem -Path $BundleDir -Filter "*.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($Installer) {
    Copy-Item $Installer.FullName (Join-Path $ReleaseDir "SheetForge-Setup-x64.exe") -Force
    Write-Host "Installer created: release\SheetForge-Setup-x64.exe" -ForegroundColor Green
}

# Copy Standalone Portable Executable
if (Test-Path $TargetExe) {
    Copy-Item $TargetExe (Join-Path $ReleaseDir "SheetForge-Portable-x64.exe") -Force
    Write-Host "Portable build created: release\SheetForge-Portable-x64.exe" -ForegroundColor Green
}

Write-Host "`nBuild Complete! Release artifacts ready in .\release\" -ForegroundColor Green
