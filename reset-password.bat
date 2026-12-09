@echo off
title Reset Password SIM-BUMDesa
cd /d %~dp0
if "%~1"=="" goto :usage
if "%~2"=="" goto :usage
echo ========================================================
echo   Reset Password SIM-BUMDesa
echo   Akun: %~1
echo ========================================================
echo.
node backend\scripts\reset-password.cjs %~1 %~2
echo.
pause
goto :eof

:usage
echo ========================================================
echo   Reset Password SIM-BUMDesa
echo ========================================================
echo.
echo   Pemakaian: reset-password.bat ^<username^> ^<password-baru^>
echo   Contoh:    reset-password.bat admin bumdesa123
echo.
echo   Password baru minimal 8 karakter, tanpa spasi.
echo   Akun yang tersedia bisa dilihat dengan cek-akun.bat
echo.
pause
