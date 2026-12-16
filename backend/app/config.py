"""Uygulama yapılandırma ayarları."""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BASE_DIR / "uploads"
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = "gemini-4-hydrogen"
EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIM = 768


def get_db_path() -> Path:
    """Veritabanı dosya yolunu ortam değişkeninden veya varsayılan konumdan döndürür."""
    env_path = os.getenv("HATA_DEFTERI_DB_PATH", "").strip()
    if env_path:
        path = Path(env_path)
        return path if path.is_absolute() else BASE_DIR / path
    return BASE_DIR / "data" / "hata_defteri.db"


DB_PATH = get_db_path()
