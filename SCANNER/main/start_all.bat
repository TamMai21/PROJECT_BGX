@echo off
chcp 65001 >nul
title HE THONG QUAN LY BAI XE - KHOI DONG DICH VU LOCAL
cls

echo =====================================================================
echo    HE THONG QUAN LY BAI XE SMARTPARK - SCANNER LOCAL RUNNER
echo =====================================================================
echo.

cd /d "%~dp0"

echo [1/5] Kiem tra Redis (Port 6379)...
powershell -NoProfile -Command "$conn = Test-NetConnection -ComputerName 127.0.0.1 -Port 6379 -InformationLevel Quiet -WarningAction SilentlyContinue; if (!$conn) { Write-Host 'Redis chua chay! Dang khoi dong container pks-redis...' -ForegroundColor Yellow; docker start pks-redis 2>$null } else { Write-Host 'Redis dang hoat dong tot tren port 6379.' -ForegroundColor Green }"
echo.

echo [2/5] Don dep cac port cu neu con chay (8386, 5000, 8000, 3002)...
powershell -NoProfile -Command "3002, 8386, 8000, 5000 | ForEach-Object { $p = $_; Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue; Write-Host ('Da giai phong port ' + $p) -ForegroundColor Cyan } }"
echo.

echo [3/5] Dang khoi dong 4 dich vu Scanner trong cac cua so rieng biet...
echo.

echo   - [1] Scanner_BE (Node.js API & RFID Arduino Listener - Port 8386)...
start "Scanner 1/4 - Backend (:8386)" cmd /k "title [SCANNER-BE :8386] && cd /d "%~dp0Scanner_BE" && npm start"

ping 127.0.0.1 -n 3 >nul

echo   - [2] Scanner_Detect_plate_v8 (Python Plate OCR - Port 5000)...
start "Scanner 2/4 - Plate OCR (:5000)" cmd /k "title [SCANNER-OCR :5000] && cd /d "%~dp0Scanner_Detect_plate_v8" && .venv\Scripts\python.exe src\python_server.py --port 5000"

ping 127.0.0.1 -n 3 >nul

echo   - [3] Scanner_auto_detect (Python YOLOv8 Camera Stream - Port 8000)...
start "Scanner 3/4 - YOLO Auto Detect (:8000)" cmd /k "title [SCANNER-YOLO :8000] && cd /d "%~dp0Scanner_auto_detect" && .venv\Scripts\python.exe detect.py"

ping 127.0.0.1 -n 3 >nul

echo   - [4] Scanner_FE (React Frontend UI - Port 3002)...
start "Scanner 4/4 - Frontend UI (:3002)" cmd /k "title [SCANNER-FE :3002] && cd /d "%~dp0Scanner_FE" && npm start"

echo.
echo =====================================================================
echo    TAT CA DICH VU DA DUOC KHOI DONG THANH CONG!
echo =====================================================================
echo   * Scanner Frontend : http://localhost:3002/
echo   * Scanner Backend  : http://localhost:8386/scanner-api
echo   * YOLO Camera Stream: http://localhost:8000/
echo   * Plate Reader OCR : http://localhost:5000/
echo.
echo Dang mo trinh duyet...
ping 127.0.0.1 -n 6 >nul
start http://localhost:3002/

echo Ban co the dong cua so nay (cac cua so dich vu van tiep tuc chay).
echo Khi muon tat tat ca dich vu, hay click file: stop_all.bat
echo =====================================================================
pause