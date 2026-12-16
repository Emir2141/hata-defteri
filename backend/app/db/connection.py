"""SQLite (WAL modu + sqlite-vec) bağlantı yönetimi."""

import sqlite3
from collections.abc import Generator
from pathlib import Path

import sqlite_vec

from app.config import get_db_path


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """WAL modu ve sqlite-vec eklentisi etkinleştirilmiş SQLite bağlantısı açar."""
    path = db_path or get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row

    conn.enable_load_extension(True)
    sqlite_vec.load(conn)
    conn.enable_load_extension(False)

    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    conn.execute("PRAGMA busy_timeout=5000;")
    return conn


def get_db() -> Generator[sqlite3.Connection, None, None]:
    """FastAPI route'ları için veritabanı bağlantısı bağımlılığı."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()
