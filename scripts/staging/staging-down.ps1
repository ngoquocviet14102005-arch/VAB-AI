$pids = Get-Content (Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) '.staging\pids.txt') -EA 0
foreach ($p in ($pids -split ',')) { if ($p) { taskkill /PID $p /T /F 2>$null | Out-Null } }
"stopped"
