@echo off
title NusaPustaka E-Perpus (Node.js + MySQL)
cd /d "%~dp0"

echo ========================================================
echo   NusaPustaka - E-Perpus (Node.js + Express + MySQL)
echo   Server berjalan di: http://localhost:3000
echo   Pastikan MySQL Laragon sudah aktif di port 3306.
echo   Tekan Ctrl+C untuk menghentikan server.
echo ========================================================
echo.

start "" "http://localhost:3000"
node server.js
