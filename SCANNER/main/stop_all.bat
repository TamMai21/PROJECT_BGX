@echo off
chcp 65001 >nul
title HE THONG QUAN LY BAI XE - DUNG DICH VU LOCAL
cls

echo =====================================================================
echo    DANG DUNG TAT CA DICH VU SCANNER LOCAL (PORTS 3002, 8386, 8000, 5000)
echo =====================================================================
echo.

powershell -NoProfile -Command "3002, 8386, 8000, 5000 | ForEach-Object { $p = $_; $conns = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue; if ($conns) { $conns | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue; Write-Host ('[OK] Da tat process dang chay tren port ' + $p) -ForegroundColor Green } } else { Write-Host ('[--] Khong co process nao chay tren port ' + $p) -ForegroundColor Gray } }"

echo.
echo =====================================================================
echo    DA TAT TOAN BO DICH VU SCANNER!
echo =====================================================================
ping 127.0.0.1 -n 3 >nul