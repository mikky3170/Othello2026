@echo off
chcp 65001 > nul
REM ========================================================
REM   OTHELLO 2026 - Coexistence Mode (/othello Path) [Port 8007]
REM ========================================================
title OTHELLO 2026 - Server [Port: 8007]

cd /d "%~dp0"

echo [1/2] Configuring Tailscale path routing...

:: 将棋王の設定を消さずに、/othello パスと /voicevox パスを追加登録
tailscale serve --bg --set-path /othello 8007
tailscale serve --bg --set-path /voicevox 50021

ping -n 2 127.0.0.1 > nul

set "TS_URL="
for /f "tokens=1" %%u in ('tailscale serve status 2^>nul ^| findstr /i "https://"') do (
    set "TS_URL=%%u"
)

cls
echo ========================================================
echo   OTHELLO 2026 AI SENSEI - COEXISTENCE MODE
echo ========================================================
echo   [PC Browser] : http://localhost:8007/index.html
if defined TS_URL (
    echo   [Smartphone] : %TS_URL%/othello/index.html
    echo   [VOICEVOX]   : %TS_URL%/voicevox/
) else (
    echo   [Warning] Tailscale HTTPS URL not found.
    echo   Please check if Tailscale is running.
)
echo ========================================================
echo   * Shogi-O and Othello can now run simultaneously!
echo ========================================================
echo.
echo Server running on Port 8007...
echo (Close this window or press Ctrl+C to stop)
echo.

start "" "http://localhost:8007/index.html"

python -m http.server 8007