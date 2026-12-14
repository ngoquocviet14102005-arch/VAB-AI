# Registers the staging PostgreSQL cluster (port 15432) as a Windows service that starts with the machine,
# so a reboot no longer leaves staging without its database. Run once from an ELEVATED PowerShell:
#   powershell -ExecutionPolicy Bypass -File scripts\staging\install-pg-service.ps1
$ErrorActionPreference = 'Stop'
$pgBin = 'D:\VAB AI-infra\pg18\bin'; $pgData = 'D:\VAB AI-infra\pgdata_15432'; $name = 'vab-staging-pg'
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { throw 'Run this script from PowerShell opened with "Run as administrator".' }
if (Get-Service $name -ErrorAction SilentlyContinue) { Write-Host "Service $name already exists."; exit 0 }
# Stop a manually started instance first; the service takes over the same data directory.
& "$pgBin\pg_ctl.exe" status -D $pgData *> $null
if ($LASTEXITCODE -eq 0) { & "$pgBin\pg_ctl.exe" stop -D $pgData -m fast }
& "$pgBin\pg_ctl.exe" register -N $name -D $pgData -S auto
Start-Service $name
Write-Host "Service $name installed and started (automatic start)."
