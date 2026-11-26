# Staging on this machine: production build + own database + random passwords + public HTTPS URL.
# URL: -Funnel = Tailscale Funnel (fixed address), otherwise Cloudflare quick tunnel (random address).
# Prereqs: native PostgreSQL on 15432 running, .next/standalone built (npm run build),
# Chat AI: stali (api.stali.vn, OpenAI-compatible) by default; -GeminiDirect calls Gemini directly instead.
# Embeddings always use Gemini directly. Needs GEMINI_API_KEY and, for stali, AI_API_KEY in .env.local
# (only those names are read). -Stali is still accepted and is now the default.
param([switch]$SkipDbSetup, [switch]$Stali, [switch]$GeminiDirect, [switch]$Funnel, [int]$Port = 3000)
$useStali = -not $GeminiDirect
$ErrorActionPreference = 'Stop'
$repo = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $repo
$state = Join-Path $repo '.staging'; New-Item -ItemType Directory -Force $state | Out-Null
$dbUrl = 'postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432/vab_staging'

# secrets for AI come from .env.local, only these names
$allowed = if ($useStali) { 'GEMINI_API_KEY', 'AI_API_KEY' } else { 'GEMINI_API_KEY' }
$secrets = @{}
foreach ($l in Get-Content "$repo\.env.local") { if ($l -match '^(GEMINI_API_KEY|AI_API_KEY)=(.+)$') { $secrets[$Matches[1]] = $Matches[2].Trim() } }
foreach ($k in $allowed) { if (-not $secrets[$k]) { throw "$k is empty in .env.local (staging runs real AI)" } }

if (-not $SkipDbSetup) {
  node scripts/staging/db-init.mjs 'postgresql://vab_test_runner:SyntheticDevOnly!2026@127.0.0.1:15432'; if ($LASTEXITCODE) { throw 'db-init failed' }
  $env:DATABASE_URL = $dbUrl
  npm run db:migrate; if ($LASTEXITCODE) { throw 'step failed: npm run db:migrate' }
  npm run db:seed:all; if ($LASTEXITCODE) { throw 'step failed: npm run db:seed:all' }
  node scripts/staging/rotate-passwords.mjs "$state\credentials.txt"; if ($LASTEXITCODE) { throw 'step failed: rotate-passwords' }
  $env:EMBEDDING_PROVIDER = 'local'; $env:EMBEDDING_MODEL = 'intfloat/multilingual-e5-small'; $env:EMBEDDING_DIMENSION = '1536'; $env:AI_EMBEDDING_RATE = '1000'
$env:EMBEDDING_PYTHON_PATH = "$repo\.venv-docling\Scripts\python.exe"; $env:EMBEDDING_WORKER_SCRIPT = "$repo\scripts\embed\embed_worker.py"
  $env:LIVE_AI_ENABLED = 'true'; $env:GEMINI_API_KEY = $secrets['GEMINI_API_KEY']
  npm run embed:backfill; if ($LASTEXITCODE) { throw 'step failed: npm run embed:backfill' }
}

# public URL first: it must be APP_URL (origin check)
$tun = $null
$url = $null
if ($Funnel) {
  # Tailscale Funnel: fixed URL (enable once with: tailscale funnel --bg 3000)
  $ts = 'C:\Program Files\Tailscale\tailscale.exe'
  Remove-Item "$state\funnel.txt" -EA 0
  Start-Process cmd.exe -ArgumentList '/c', "`"`"$ts`" funnel --bg $Port > `"$state\funnel.txt`" 2>&1`"" -WindowStyle Hidden | Out-Null
  for ($i = 0; $i -lt 20 -and -not $url; $i++) {
    Start-Sleep 2
    $m = Select-String -Path "$state\funnel.txt" -Pattern 'https://[a-z0-9.-]+\.ts\.net' -EA 0 | Select-Object -First 1
    if ($m) { $url = $m.Matches[0].Value }
  }
  if (-not $url) { Write-Host 'Tailscale Funnel khong khoi dong duoc (mang co the dang chan Tailscale). Chuyen sang Cloudflare quick tunnel: link se KHAC link co dinh.' }
}
if (-not $url) {
  $tlog = "$state\tunnel.log"; Remove-Item $tlog -EA 0
  $tun = Start-Process 'C:\Program Files (x86)\cloudflared\cloudflared.exe' -ArgumentList 'tunnel', '--no-autoupdate', '--url', "http://127.0.0.1:$Port" -WindowStyle Hidden -PassThru -RedirectStandardError $tlog -RedirectStandardOutput "$state\tunnel.out"
  for ($i = 0; $i -lt 30 -and -not $url; $i++) {
    Start-Sleep 2
    if (Test-Path $tlog) { $m = Select-String -Path $tlog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1; if ($m) { $url = $m.Matches[0].Value } }
  }
  if (-not $url) { taskkill /PID $tun.Id /T /F | Out-Null; throw 'tunnel URL not found' }
}

$sa = "$repo\.next\standalone"
Remove-Item "$sa\.next\static" -Recurse -Force -EA 0; Copy-Item "$repo\.next\static" "$sa\.next\static" -Recurse
Remove-Item "$sa\public" -Recurse -Force -EA 0; Copy-Item "$repo\public" "$sa\public" -Recurse
$env:NODE_ENV = 'production'; $env:PORT = "$Port"; $env:HOSTNAME = '127.0.0.1'; $env:DATABASE_URL = $dbUrl
$env:AUTH_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 } | ForEach-Object { [byte]$_ }))
$env:STORAGE_SIGNING_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 } | ForEach-Object { [byte]$_ }))
$env:APP_URL = $url; $env:NEXT_PUBLIC_APP_URL = $url; $env:CSP_ENFORCE = 'true'; $env:ENABLE_DEMO_AUTH = 'false'
$env:AUTH_COOKIE_NAME = 'vab_session'; $env:AUTH_SESSION_HOURS = '8'; $env:NEXT_TELEMETRY_DISABLED = '1'
if ($useStali) { $env:AI_PROVIDER = 'compatible'; $env:AI_MODEL = 'gemini-3.8-flash'; $env:AI_BASE_URL = 'https://api.stali.vn/v1'; $env:AI_API_KEY = $secrets['AI_API_KEY'] } else { $env:AI_PROVIDER = 'gemini' }
$env:EMBEDDING_PROVIDER = 'local'; $env:EMBEDDING_MODEL = 'intfloat/multilingual-e5-small'; $env:EMBEDDING_DIMENSION = '1536'; $env:AI_EMBEDDING_RATE = '1000'
$env:EMBEDDING_PYTHON_PATH = "$repo\.venv-docling\Scripts\python.exe"; $env:EMBEDDING_WORKER_SCRIPT = "$repo\scripts\embed\embed_worker.py"
$env:LIVE_AI_ENABLED = 'true'; $env:GEMINI_API_KEY = $secrets['GEMINI_API_KEY']
$env:RETRIEVAL_CONTEXT_CHUNKS = '10'; $env:RETRIEVAL_CONTEXT_CHARACTERS = '20000'
$srv = Start-Process node -ArgumentList 'server.js' -WorkingDirectory $sa -WindowStyle Hidden -PassThru -RedirectStandardOutput "$state\server.out.log" -RedirectStandardError "$state\server.err.log"
"$(if ($tun) { $tun.Id }),$($srv.Id)" | Set-Content "$state\pids.txt"
Write-Host "STAGING URL: $url"
Write-Host "Credentials: $state\credentials.txt  (stop: scripts\staging\staging-down.ps1)"
