"""Veritabanı şeması ve başlangıç kurulumu."""

import sqlite3

from app.db.connection import get_connection

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    preferred_mode TEXT NOT NULL DEFAULT 'code' CHECK (preferred_mode IN ('code', 'yks')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mistakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL CHECK (mode IN ('code', 'yks')),
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    prompt_text TEXT NOT NULL,
    broken_code TEXT,
    language TEXT DEFAULT 'python',
    user_answer TEXT,
    correct_choice TEXT CHECK (correct_choice IS NULL OR correct_choice IN ('A', 'B', 'C', 'D', 'E')),
    user_choice TEXT CHECK (user_choice IS NULL OR user_choice IN ('A', 'B', 'C', 'D', 'E')),
    options_json TEXT,
    image_url TEXT,
    solution_text TEXT,
    fixed_code TEXT,
    solution_revealed INTEGER NOT NULL DEFAULT 0 CHECK (solution_revealed IN (0, 1)),
    current_hint_level INTEGER NOT NULL DEFAULT 1,
    is_resolved INTEGER NOT NULL DEFAULT 0 CHECK (is_resolved IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_mistakes_user_mode
    ON mistakes(user_id, mode, created_at DESC);

CREATE TABLE IF NOT EXISTS socratic_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mistake_id INTEGER NOT NULL REFERENCES mistakes(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'student')),
    content TEXT NOT NULL,
    hint_level INTEGER,
    guiding_question TEXT,
    jailbreak_flagged INTEGER NOT NULL DEFAULT 0 CHECK (jailbreak_flagged IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_socratic_mistake
    ON socratic_messages(mistake_id, id ASC);

CREATE TABLE IF NOT EXISTS chronic_risk_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL CHECK (mode IN ('code', 'yks')),
    category TEXT NOT NULL,
    risk_score REAL NOT NULL DEFAULT 0.0,
    mistake_count INTEGER NOT NULL DEFAULT 0,
    correct_review_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, mode, category)
);

CREATE TABLE IF NOT EXISTS review_quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL CHECK (mode IN ('code', 'yks')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    total_questions INTEGER NOT NULL DEFAULT 5,
    score INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT
);

CREATE TABLE IF NOT EXISTS review_quiz_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL REFERENCES review_quizzes(id) ON DELETE CASCADE,
    mistake_id INTEGER REFERENCES mistakes(id) ON DELETE SET NULL,
    question_order INTEGER NOT NULL DEFAULT 1,
    category TEXT NOT NULL,
    question_text TEXT NOT NULL,
    starter_code TEXT,
    options_json TEXT,
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    user_answer TEXT,
    is_correct INTEGER CHECK (is_correct IS NULL OR is_correct IN (0, 1)),
    answered_at TEXT
);

CREATE VIRTUAL TABLE IF NOT EXISTS mistake_embeddings USING vec0(
    mistake_id INTEGER PRIMARY KEY,
    user_id INTEGER PARTITION KEY,
    mode TEXT,
    embedding FLOAT[768]
);
"""


def _ensure_column(
    conn: sqlite3.Connection, table: str, column: str, definition: str
) -> None:
    cols = {row[1] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def init_db(conn: sqlite3.Connection | None = None) -> None:
    """Tüm tabloları ve vec0 sanal tablosunu oluşturur."""
    own_conn = conn is None
    target_conn = conn if conn is not None else get_connection()
    try:
        target_conn.executescript(SCHEMA_SQL)
        _ensure_column(target_conn, "socratic_messages", "guiding_question", "TEXT")
        _ensure_column(
            target_conn,
            "socratic_messages",
            "jailbreak_flagged",
            "INTEGER NOT NULL DEFAULT 0",
        )
        _ensure_column(
            target_conn, "review_quizzes", "total_questions", "INTEGER NOT NULL DEFAULT 5"
        )
        _ensure_column(target_conn, "review_quizzes", "score", "INTEGER")
        _ensure_column(
            target_conn,
            "review_quiz_items",
            "question_order",
            "INTEGER NOT NULL DEFAULT 1",
        )
        target_conn.commit()
    finally:
        if own_conn:
            target_conn.close()
