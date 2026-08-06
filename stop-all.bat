@echo off
title Nyaya Sathi - Stop All Services
color 0C

echo.
echo  ============================================
echo   Nyaya Sathi - Stopping All Services
echo  ============================================
echo.

echo [1/3] Stopping Node.js processes (Backend, Frontend, OpenWA)...
taskkill /FI "WINDOWTITLE eq Nyaya Sathi Backend*" /T /F >NUL 2>&1
taskkill /FI "WINDOWTITLE eq Nyaya Sathi Frontend*" /T /F >NUL 2>&1
taskkill /FI "WINDOWTITLE eq OpenWA Gateway*" /T /F >NUL 2>&1
echo        Done.

echo [2/3] Stopping Ollama server...
taskkill /FI "WINDOWTITLE eq Ollama Server*" /T /F >NUL 2>&1
echo        Done.

echo [3/3] Cleaning up any orphaned node processes on dev ports...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >NUL 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >NUL 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":2785 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >NUL 2>&1
)

echo.
echo  ============================================
echo   All services stopped.
echo  ============================================
echo.
pause
