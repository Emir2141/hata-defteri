import sqlite3

from app.db.vector_store import find_similar_mistakes, upsert_mistake_embedding
from app.services.ai_client import generate_embedding


def test_sqlite_wal_and_vec_loaded(db_conn: sqlite3.Connection) -> None:
    """Verify SQLite WAL mode, foreign keys, and sqlite-vec extension are active."""
    journal_mode = db_conn.execute("PRAGMA journal_mode;").fetchone()[0]
    assert str(journal_mode).lower() == "wal"

    fk_enabled = db_conn.execute("PRAGMA foreign_keys;").fetchone()[0]
    assert int(fk_enabled) == 1

    vec_version = db_conn.execute("SELECT vec_version();").fetchone()[0]
    assert isinstance(vec_version, str) and len(vec_version) > 0


def test_user_mistake_and_vector_isolation(db_conn: sqlite3.Connection) -> None:
    """Verify mistakes and vector similarity results are strictly isolated per user_id."""
    u1 = db_conn.execute(
        "INSERT INTO users (name) VALUES (?)", ("Ali",)
    ).lastrowid
    u2 = db_conn.execute(
        "INSERT INTO users (name) VALUES (?)", ("Ayşe",)
    ).lastrowid

    m1 = db_conn.execute(
        """
        INSERT INTO mistakes (
            user_id, mode, category, title, prompt_text, broken_code
        ) VALUES (?, 'code', 'Döngü Sınırı', 'Liste sınır taşması', 'range(len(a)+1) hatası', 'for i in range(len(a)+1): pass')
        """,
        (u1,),
    ).lastrowid
    m2 = db_conn.execute(
        """
        INSERT INTO mistakes (
            user_id, mode, category, title, prompt_text, broken_code
        ) VALUES (?, 'code', 'Döngü Sınırı', 'Ayşe döngü hatası', 'range(len(a)+1) hatası', 'for i in range(len(a)+1): pass')
        """,
        (u2,),
    ).lastrowid
    db_conn.commit()

    emb = generate_embedding("range(len(a)+1) döngü sınırı hatası")
    upsert_mistake_embedding(db_conn, int(m1), int(u1), "code", emb)
    upsert_mistake_embedding(db_conn, int(m2), int(u2), "code", emb)
    db_conn.commit()

    results_u1 = find_similar_mistakes(db_conn, int(u1), "code", emb, limit=5)
    returned_ids_u1 = {int(item["id"]) for item in results_u1}
    assert int(m1) in returned_ids_u1
    assert int(m2) not in returned_ids_u1

    results_u2 = find_similar_mistakes(db_conn, int(u2), "code", emb, limit=5)
    returned_ids_u2 = {int(item["id"]) for item in results_u2}
    assert int(m2) in returned_ids_u2
    assert int(m1) not in returned_ids_u2
