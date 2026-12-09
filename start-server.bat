@echo off
title SIM BUMDesa Local Server
cd /d %~dp0
echo ========================================================
echo   Menjalankan Server SIM BUMDesa V1.0 (Port 5000)
echo   Akses Web: http://localhost:5000
echo ========================================================
echo.
REM Perbaikan v1.2.2: server tidak akan jalan bila dependensi belum
REM terpasang atau backend\.env belum ada (dulu crash diam-diam dengan
REM "Cannot find module 'bcryptjs'"). Cek dan perbaiki otomatis dulu.
if not exist backend\node_modules\bcryptjs (
  echo Dependensi backend belum terpasang. Menjalankan npm install...
  echo (hanya sekali; selanjutnya langsung jalan)
  call npm.cmd install --prefix backend
  echo.
)
if not exist backend\.env (
  echo File backend\.env belum ada. Membuat dari template...
  node -e "const c=require('crypto');const fs=require('fs');let s=fs.readFileSync('backend/.env.example','utf8');s=s.replace('ISI_DENGAN_STRING_ACAK_MINIMAL_32_KARAKTER',c.randomBytes(48).toString('hex'));fs.writeFileSync('backend/.env',s);"
  echo File backend\.env dibuat dengan JWT_SECRET acak.
  echo.
)
npm.cmd run dev:backend
pause
