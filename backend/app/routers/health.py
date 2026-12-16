"""Sağlık kontrolü ve yerel ağ (LAN) paylaşım bilgisi uç noktaları."""

import os
import socket
import sqlite3

from fastapi import APIRouter, Depends

from app.config import FRONTEND_DIST_DIR, GEMINI_MODEL
from app.db.connection import get_db
from app.services.ai_client import get_ai_source, has_gemini_key

router = APIRouter(prefix="/api", tags=["health"])


def _detect_local_ip() -> str:
    """Bilgisayarın yerel Wi-Fi / LAN IPv4 adresini güvenli şekilde tespit eder."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.settimeout(0.2)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass

    try:
        _, _, ips = socket.gethostbyname_ex(socket.gethostname())
        for ip in ips:
            if ip and not ip.startswith("127.") and "." in ip:
                return ip
    except OSError:
        pass

    return "127.0.0.1"


@router.get("/health")
def health_check(conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """Veritabanı (WAL, sqlite-vec) ve yapay zeka mod durumunu döndürür."""
    journal_mode = conn.execute("PRAGMA journal_mode;").fetchone()[0]
    vec_version = conn.execute("SELECT vec_version();").fetchone()[0]
    return {
        "status": "ok",
        "journal_mode": journal_mode,
        "sqlite_vec_version": vec_version,
        "ai_mode": "gemini" if has_gemini_key() else "fallback",
        "ai_source": get_ai_source(),
        "model": GEMINI_MODEL,
    }


@router.get("/network-info")
def network_info() -> dict:
    """PC ve aynı Wi-Fi ağındaki telefonlar için erişim adreslerini döndürür."""
    local_ip = _detect_local_ip()
    port = int(os.getenv("PORT", "8000"))
    return {
        "local_ip": local_ip,
        "port": port,
        "pc_url": f"http://localhost:{port}",
        "lan_url": f"http://{local_ip}:{port}",
        "has_production_bundle": (FRONTEND_DIST_DIR / "index.html").is_file(),
    }
