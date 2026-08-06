@echo off
title Nyaya Sathi - Full Stack Launcher
color 0A

echo.
echo  ============================================
echo   Nyaya Sathi - One-Click Dev Launcher
echo  ============================================
echo.

REM ── Paths ──────────────────────────────────────
set PROJECT_ROOT=%~dp0
set BACKEND_DIR=%PROJECT_ROOT%backend
set FRONTEND_DIR=%PROJECT_ROOT%frontend
set OPENWA_DIR=%PROJECT_ROOT%..\OpenWA

REM ── 1. Start Ollama (if not already running) ──
echo [1/4] Starting Ollama...
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I "ollama.exe" >NUL
if %ERRORLEVEL% == 0 (
    echo        Ollama is already running. Skipping.
) else (
    start "Ollama Server" cmd /k "title Ollama Server && ollama serve"
    echo        Ollama server started.
    timeout /t 3 /nobreak >NUL
)

REM  Pull the model if not already available (runs in background, non-blocking)
echo        Ensuring llama3.2:3b model is available...
start /b "" cmd /c "ollama pull llama3.2:3b >NUL 2>&1"

REM ── 2. Start OpenWA ────────────────────────────
echo [2/4] Starting OpenWA (WhatsApp API Gateway)...
if exist "%OPENWA_DIR%\package.json" (
    start "OpenWA" cmd /k "title OpenWA Gateway && cd /d "%OPENWA_DIR%" && npm run dev"
    echo        OpenWA started on http://localhost:2785
) else (
    echo        WARNING: OpenWA not found at %OPENWA_DIR%. Skipping.
)

REM ── 3. Start Backend ───────────────────────────
echo [3/4] Starting Nyaya Sathi Backend...
if exist "%BACKEND_DIR%\package.json" (
    start "Backend" cmd /k "title Nyaya Sathi Backend && cd /d "%BACKEND_DIR%" && npm run dev"
    echo        Backend started on http://localhost:5000
) else (
    echo        ERROR: Backend not found at %BACKEND_DIR%!
)

REM ── 4. Start Frontend ──────────────────────────
echo [4/4] Starting Nyaya Sathi Frontend...
if exist "%FRONTEND_DIR%\package.json" (
    start "Frontend" cmd /k "title Nyaya Sathi Frontend && cd /d "%FRONTEND_DIR%" && npm run dev"
    echo        Frontend started (Vite dev server)
) else (
    echo        ERROR: Frontend not found at %FRONTEND_DIR%!
)

echo.
echo  ============================================
echo   All services launched!
echo  ============================================
echo.
echo   Ollama:    http://localhost:11434
echo   OpenWA:    http://localhost:2785
echo   Backend:   http://localhost:5000
echo   Frontend:  http://localhost:5173
echo.
echo   Press any key to exit this launcher...
echo   (The services will keep running in their own windows)
echo  ============================================
pause >NUL
