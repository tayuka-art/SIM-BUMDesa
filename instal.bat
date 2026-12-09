@echo off
title Instalasi SIM-BUMDesa (sekali saja)
cd /d %~dp0
echo ========================================================
echo   Instalasi SIM-BUMDesa V1.4.5
echo   (jalankan sekali saja setelah mengekstrak ZIP)
echo ========================================================
echo.
echo [1/5] Memeriksa Node.js...
node --version >nul 2>&1
if errorlevel 1 (
  echo Node.js tidak ditemukan. Pasang Node.js 20 atau lebih baru dulu,
  echo lalu jalankan instal.bat ini lagi.
  pause
  exit /b 1
)
node --version
echo.
echo [2/5] Install dependensi backend (termasuk bcryptjs)...
call npm.cmd install --prefix backend
if errorlevel 1 (
  echo Gagal install dependensi backend. Periksa koneksi internet,
  echo lalu jalankan instal.bat ini lagi.
  pause
  exit /b 1
)
echo.
echo [3/5] Build backend (agar backend\dist tidak kedaluwarsa)...
call npm.cmd run build --prefix backend
if errorlevel 1 (
  echo Gagal build backend. Kirim isi jendela ini ke pengembang.
  pause
  exit /b 1
)
echo.
echo [4/5] Install dependensi frontend dan build halaman web...
call npm.cmd install --prefix frontend
if errorlevel 1 (
  echo Gagal install dependensi frontend. Periksa koneksi internet,
  echo lalu jalankan instal.bat ini lagi.
  pause
  exit /b 1
)
call npm.cmd run build --prefix frontend
if errorlevel 1 (
  echo Gagal build frontend. Kirim isi jendela ini ke pengembang.
  pause
  exit /b 1
)
echo.
echo [5/5] Menyiapkan konfigurasi backend (backend\.env)...
if not exist backend\.env (
  node -e "const c=require('crypto');const fs=require('fs');let s=fs.readFileSync('backend/.env.example','utf8');s=s.replace('ISI_DENGAN_STRING_ACAK_MINIMAL_32_KARAKTER',c.randomBytes(48).toString('hex'));fs.writeFileSync('backend/.env',s);"
  echo File backend\.env dibuat dengan JWT_SECRET acak.
) else (
  echo File backend\.env sudah ada, tidak diubah.
)
echo.
echo ========================================================
echo   Instalasi selesai. Menjalankan server...
echo   Akses Web: http://localhost:5000
echo   Login demo: direktur / bumdesa123
echo   (segera ganti password lewat menu Ganti Password)
echo ========================================================
echo.
call start-server.bat
