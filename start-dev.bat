@echo off
title SIM BUMDesa Dev Runner
echo ========================================================
echo   Membuka Backend (Port 5000) dan Frontend (Port 5173)...
echo ========================================================
start "SIM BUMDesa - Backend API (:5000)" cmd /k "npm.cmd run dev:backend"
start "SIM BUMDesa - Frontend Vite (:5173)" cmd /k "npm.cmd run dev:frontend"
echo Kedua server sedang berjalan di jendela terminal terpisah.
echo.
echo - Frontend HMR : http://localhost:5173
echo - Backend API  : http://localhost:5000
echo ========================================================
