@echo off
REM Khởi động cả Backend (API) và Frontend cùng lúc cho môi trường phát triển.
REM Frontend gọi API tại https://localhost:7136 -> BẮT BUỘC chạy API bằng profile "https".

echo ============================================
echo   POS SYSTEM - DEV
echo   Backend : https://localhost:7136 (Swagger: /swagger)
echo   Frontend: http://localhost:5173
echo ============================================

start "POS API"      cmd /k "cd /d %~dp0POSSystem.API && dotnet run --launch-profile https"
timeout /t 3 /nobreak >nul
start "POS Frontend"  cmd /k "cd /d %~dp0pos-frontend && npm run dev"

echo Da mo 2 cua so. Dong cua so nay khong sao.
