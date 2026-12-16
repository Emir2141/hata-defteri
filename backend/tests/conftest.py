import sqlite3
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def temp_db_path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Configure a fresh temporary file-based SQLite database for each test."""
    db_path = tmp_path / "test.db"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    import app.config as config_mod
    import app.db.connection as conn_mod
    import app.services.ai_client as ai_client_mod

    monkeypatch.setattr(config_mod, "DB_PATH", db_path, raising=False)
    monkeypatch.setattr(conn_mod, "DB_PATH", db_path, raising=False)
    monkeypatch.setattr(config_mod, "UPLOADS_DIR", uploads_dir, raising=False)
    monkeypatch.setattr(config_mod, "GEMINI_API_KEY", "", raising=False)
    monkeypatch.setattr(ai_client_mod, "GEMINI_API_KEY", "", raising=False)

    return db_path


@pytest.fixture()
def db_conn(temp_db_path: Path) -> sqlite3.Connection:
    """Initialize schema on the temporary database and yield a WAL/vec connection."""
    from app.db.connection import get_connection
    from app.db.schema import init_db

    conn = get_connection(temp_db_path)
    init_db(conn)
    try:
        yield conn
    finally:
        conn.close()


@pytest.fixture()
def client(temp_db_path: Path, db_conn: sqlite3.Connection) -> TestClient:
    """Provide a FastAPI TestClient wired to the temporary database."""
    from app.db.connection import get_db
    from app.main import app

    def _override_get_db():
        yield db_conn

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
