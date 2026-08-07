@echo off
title Nyaya Sathi - Full Stack Launcher
color 0A

echo.
echo  ============================================
echo   Nyaya Sathi - One-Click Dev Launcher
echo  ============================================
echo.

REM -- Paths --
set PROJECT_ROOT=%~dp0
set BACKEND_DIR=%PROJECT_ROOT%backend
set FRONTEND_DIR=%PROJECT_ROOT%frontend
set OPENWA_DIR=%PROJECT_ROOT%..\OpenWA

REM -- 1. Start OpenWA --
echo [1/3] Starting OpenWA (WhatsApp API Gateway)...
if exist "%OPENWA_DIR%\package.json" (
    start "OpenWA" cmd /k "title OpenWA Gateway && cd /d "%OPENWA_DIR%" && npm run dev"
    echo        OpenWA started on http://localhost:2785
) else (
    echo        WARNING: OpenWA not found at %OPENWA_DIR%. Skipping.
)

REM -- 2. Start Backend --
echo [2/3] Starting Nyaya Sathi Backend...
if exist "%BACKEND_DIR%\package.json" (
    start "Backend" cmd /k "title Nyaya Sathi Backend && cd /d "%BACKEND_DIR%" && npm run dev"
    echo        Backend started on http://localhost:5000
) else (
    echo        ERROR: Backend not found at %BACKEND_DIR%!
)

REM -- 3. Start Frontend --
echo [3/3] Starting Nyaya Sathi Frontend...
if exist "%FRONTEND_DIR%\package.json" (
    start "Frontend" cmd /k "title Nyaya Sathi Frontend && cd /d "%FRONTEND_DIR%" && npm run dev"
    echo        Frontend started ^(Vite dev server^)
) else (
    echo        ERROR: Frontend not found at %FRONTEND_DIR%!
)

echo.
echo  ============================================
echo   All services launched!
echo  ============================================
echo.
echo   AI Model:  Groq API (llama-3.3-70b-versatile)
echo   OpenWA:    http://localhost:2785
echo   Backend:   http://localhost:5000
echo   Frontend:  http://localhost:5173
echo.
echo   Press any key to exit this launcher...
echo   (The services will keep running in their own windows)
echo  ============================================
pause >NUL
