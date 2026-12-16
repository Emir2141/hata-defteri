@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo Gelistirme modu baslatiliyor (Backend :8000 + Vite :5173)...
start "Hata Defteri Backend" cmd /k "backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 0.0.0.0 --port 8000 --reload"
start "Hata Defteri Frontend" cmd /k "npm --prefix frontend run dev -- --host --port 5173"
timeout /t 2 >nul
start "" "http://localhost:5173"
