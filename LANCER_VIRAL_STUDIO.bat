@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   VIRAL STUDIO HUB - TOUS LES STYLES EN 1 CLIC (100%% GRATUIT)
echo ============================================================
echo.
echo Ouverture de http://localhost:3456 ...
start "" "http://localhost:3456"
node "%~dp0studio-app\server.mjs"
pause
