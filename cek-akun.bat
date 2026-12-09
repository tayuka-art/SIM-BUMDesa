@echo off
title Cek Akun Login SIM-BUMDesa
cd /d %~dp0
echo ========================================================
echo   Cek Akun Login SIM-BUMDesa
echo   (hanya membaca database, tidak mengubah apa pun)
echo ========================================================
echo.
node backend\scripts\cek-akun.cjs
echo.
pause
