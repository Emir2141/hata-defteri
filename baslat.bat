@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ========================================================
echo   HATA DEFTERI - Tek Tikla Baslatici (PC & Telefon)
echo ========================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [HATA] Python 3 bulunamadi! Lutfen python.org adresinden Python 3.12+ yukleyin.
    pause
    exit /b 1
)

if not exist "backend\.venv\Scripts\python.exe" (
    echo [1/3] Python sanal ortami olusturuluyor...
    python -m venv backend\.venv
    if errorlevel 1 (
        echo [HATA] Sanal ortam olusturulamadi.
        pause
        exit /b 1
    )
    echo [2/3] Backend paketleri yukleniyor...
    backend\.venv\Scripts\python.exe -m pip install --upgrade pip
    backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
    if errorlevel 1 (
        echo [HATA] Backend paketleri yuklenemedi.
        pause
        exit /b 1
    )
)

if not exist "frontend\dist\index.html" (
    where npm >nul 2>&1
    if not errorlevel 1 (
        echo [3/3] Arayuz derleniyor...
        if not exist "frontend\node_modules" (
            call npm --prefix frontend install
        )
        call npm --prefix frontend run build
    ) else (
        echo [UYARI] frontend\dist bulunamadi ve npm kurulu degil.
        echo Arkadasindan gelen hazir pakette frontend\dist klasorunun oldugundan emin ol.
    )
)

for /f "delims=" %%I in ('backend\.venv\Scripts\python.exe -c "import socket; s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM); s.settimeout(0.2); s.connect(('8.8.8.8',80)); print(s.getsockname()[0]); s.close()" 2^>nul') do set "LAN_IP=%%I"
if "%LAN_IP%"=="" set "LAN_IP=127.0.0.1"

echo.
echo --------------------------------------------------------
echo   Bilgisayarda Ac : http://localhost:8000
echo   Telefonda Ac    : http://%LAN_IP%:8000
echo   (Telefon ve PC ayni Wi-Fi aginda olmalidir)
echo   Telefona indirmek icin uygulamada "Rehber" sekmesindeki
echo   QR kodu telefon kameranla okutman yeterlidir.
echo --------------------------------------------------------
echo   Kapatmak icin bu pencereyi kapatabilir veya Ctrl+C basabilirsin.
echo.

start "" "http://localhost:8000"
backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 0.0.0.0 --port 8000
pause
