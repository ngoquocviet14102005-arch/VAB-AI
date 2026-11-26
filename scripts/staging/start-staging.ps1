# One-click staging: starts PostgreSQL if needed, builds if needed, starts app + tunnel, shows link.
$ErrorActionPreference = 'Continue'
$repo = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $repo
$pgBin = 'D:\VAB AI-infra\pg18\bin'; $pgData = 'D:\VAB AI-infra\pgdata_15432'
$state = Join-Path $repo '.staging'; New-Item -ItemType Directory -Force $state | Out-Null
function Step($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Pg-Up { try { $env:PGPASSWORD = 'SyntheticDevOnly!2026'; (& "$pgBin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d postgres -tA -c 'select 1' 2>$null | Out-String).Trim() -eq '1' } catch { $false } }

Step 'Dừng bản staging cũ (nếu có)'
& "$PSScriptRoot\staging-down.ps1" | Out-Null

Step 'Cơ sở dữ liệu PostgreSQL (cổng 15432)'
if (-not (Pg-Up)) {
  Remove-Item "$pgData\postmaster.pid" -EA 0
  Start-Process "$pgBin\pg_ctl.exe" -ArgumentList 'start', '-D', "`"$pgData`"", '-l', "`"$state\pg.log`"" -WindowStyle Hidden | Out-Null
  Write-Host 'Đang khởi động, chờ tối đa ~2 phút...'
  for ($i = 0; $i -lt 40 -and -not (Pg-Up); $i++) { Start-Sleep 3 }
}
if (-not (Pg-Up)) { Write-Host 'KHÔNG khởi động được PostgreSQL. Xem .staging\pg.log' -ForegroundColor Red; Read-Host 'Nhấn Enter để đóng'; exit 1 }
Write-Host 'PostgreSQL sẵn sàng.' -ForegroundColor Green

Step 'Kiểm tra bản build'
if (-not (Test-Path "$repo\.next\standalone\server.js")) { Write-Host 'Chưa có bản build, đang build (vài phút)...'; $env:NEXT_TELEMETRY_DISABLED = '1'; npm run build }

Step 'Kiểm tra dữ liệu staging'
$env:PGPASSWORD = 'SyntheticDevOnly!2026'
# PostgreSQL may still be recovering after a crash; wait until it answers before deciding anything.
$has = ''
for ($i = 0; $i -lt 40 -and $has -ne '1'; $i++) {
  $has = (& "$pgBin\psql.exe" -h 127.0.0.1 -p 15432 -U vab_test_runner -d postgres -tA -c "select 1 from pg_database where datname='vab_staging'" 2>$null | Out-String).Trim()
  if ($has -ne '1') { Start-Sleep 3 }
}
$args2 = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot\staging-up.ps1`"", '-Funnel')
if (Test-Path "$state\credentials.txt") {
  # Existing staging: never re-seed or rotate passwords automatically (that would wipe imported documents).
  if ($has -ne '1') { Write-Host 'Không đọc được database vab_staging. Xem .staging\pg.log rồi chạy lại.' -ForegroundColor Red; Read-Host 'Nhấn Enter để đóng'; exit 1 }
  $args2 += '-SkipDbSetup'; Write-Host 'Dùng dữ liệu staging có sẵn.'
} else { Write-Host 'Lần đầu: tạo database, seed, đặt mật khẩu, embedding (vài phút)...' }

Step 'Khởi động ứng dụng và đường hầm công khai'
Remove-Item "$state\up.out", "$state\up.err" -EA 0
$p = Start-Process powershell -ArgumentList $args2 -WindowStyle Hidden -PassThru -RedirectStandardOutput "$state\up.out" -RedirectStandardError "$state\up.err"
$url = $null
for ($i = 0; $i -lt 150 -and -not $url; $i++) { Start-Sleep 4; $m = Select-String -Path "$state\up.out" -Pattern 'STAGING URL: (https://\S+)' -EA 0; if ($m) { $url = $m.Matches[0].Groups[1].Value }; if ($p.HasExited -and -not $url) { break } }
if (-not $url) { Write-Host 'Khởi động thất bại. Chi tiết:' -ForegroundColor Red; Get-Content "$state\up.err" -Tail 15 -EA 0; Read-Host 'Nhấn Enter để đóng'; exit 1 }

Step 'Chờ đường hầm sẵn sàng'
$ok = $false
for ($i = 0; $i -lt 30 -and -not $ok; $i++) { try { $ok = (Invoke-WebRequest "$url/login" -UseBasicParsing -TimeoutSec 20).StatusCode -eq 200 } catch { Start-Sleep 5 } }
Set-Content "$state\URL.txt" $url
Set-Clipboard $url
Write-Host ''
if ($ok) { Write-Host 'STAGING ĐÃ CHẠY' -ForegroundColor Green } else { Write-Host 'Đường hầm chưa phản hồi, thử mở lại link sau ít phút.' -ForegroundColor Yellow }
Write-Host "Link (đã chép vào clipboard): $url" -ForegroundColor Green
if ($url -notmatch '\.ts\.net') { Write-Host 'LƯU Ý: mạng hiện tại chặn Tailscale nên đây là link TẠM (đổi mỗi lần chạy), không phải link cố định maycuango.tail36a5b7.ts.net. Muốn dùng link cố định, kết nối mạng khác (ví dụ điện thoại phát Wi-Fi) rồi chạy lại.' -ForegroundColor Yellow }
Write-Host "Mật khẩu từng tài khoản: $state\credentials.txt"
Write-Host 'Để máy bật và ĐỪNG tắt tiến trình. Tắt staging bằng shortcut "Dừng VAB Staging".'
Start-Process $url
Start-Process notepad.exe "$state\credentials.txt"
Read-Host "`nNhấn Enter để đóng cửa sổ này (staging vẫn chạy nền)"
