#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "========================================================"
echo "  HATA DEFTERI - Tek Tikla Baslatici (PC & Telefon)"
echo "========================================================"

if ! command -v python3 >/dev/null 2>&1; then
  echo "[HATA] python3 bulunamadi! Lutfen Python 3.12+ yukleyin."
  exit 1
fi

if [ ! -x "backend/.venv/bin/python" ]; then
  echo "[1/3] Python sanal ortami olusturuluyor..."
  python3 -m venv backend/.venv
  echo "[2/3] Backend paketleri yukleniyor..."
  backend/.venv/bin/python -m pip install --upgrade pip
  backend/.venv/bin/python -m pip install -r backend/requirements.txt
fi

if [ ! -f "frontend/dist/index.html" ] && command -v npm >/dev/null 2>&1; then
  echo "[3/3] Arayuz derleniyor..."
  [ -d "frontend/node_modules" ] || npm --prefix frontend install
  npm --prefix frontend run build
fi

LAN_IP="$(python3 -c "import socket; s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM); s.settimeout(0.2); s.connect(('8.8.8.8',80)); print(s.getsockname()[0]); s.close()" 2>/dev/null || echo 127.0.0.1)"

echo ""
echo "--------------------------------------------------------"
echo "  Bilgisayarda Ac : http://localhost:8000"
echo "  Telefonda Ac    : http://${LAN_IP}:8000"
echo "  (Telefon ve PC ayni Wi-Fi aginda olmalidir)"
echo "--------------------------------------------------------"
echo ""

if command -v open >/dev/null 2>&1; then
  open "http://localhost:8000" || true
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:8000" || true
fi

exec backend/.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
