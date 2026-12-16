"""Kronik risk puanı hesaplama ve analiz servisi."""

import sqlite3

from app.constants import CATEGORIES_BY_MODE, validate_category_for_mode


def init_user_risk_scores(conn: sqlite3.Connection, user_id: int) -> None:
    """Kullanıcı için 4 Kod + 4 YKS toplam 8 kategorilik risk satırını 0.0 ile başlatır."""
    rows = [
        (user_id, mode, category)
        for mode, categories in CATEGORIES_BY_MODE.items()
        for category in categories
    ]
    conn.executemany(
        """
        INSERT OR IGNORE INTO chronic_risk_scores (
            user_id, mode, category, risk_score, mistake_count, correct_review_count
        ) VALUES (?, ?, ?, 0.0, 0, 0)
        """,
        rows,
    )


def _ensure_risk_row(
    conn: sqlite3.Connection, user_id: int, mode: str, category: str
) -> sqlite3.Row:
    """Risk satırını getirir; yoksa oluşturup döndürür."""
    validate_category_for_mode(mode, category)
    row = conn.execute(
        """
        SELECT risk_score, mistake_count, correct_review_count
        FROM chronic_risk_scores
        WHERE user_id = ? AND mode = ? AND category = ?
        """,
        (user_id, mode, category),
    ).fetchone()
    if row is None:
        conn.execute(
            """
            INSERT INTO chronic_risk_scores (
                user_id, mode, category, risk_score, mistake_count, correct_review_count
            ) VALUES (?, ?, ?, 0.0, 0, 0)
            """,
            (user_id, mode, category),
        )
        row = conn.execute(
            """
            SELECT risk_score, mistake_count, correct_review_count
            FROM chronic_risk_scores
            WHERE user_id = ? AND mode = ? AND category = ?
            """,
            (user_id, mode, category),
        ).fetchone()
    return row


def record_new_mistake_risk(
    conn: sqlite3.Connection, user_id: int, mode: str, category: str
) -> None:
    """Yeni hata eklendiğinde ilgili kategorinin risk puanını artırır."""
    _ensure_risk_row(conn, user_id, mode, category)
    conn.execute(
        """
        UPDATE chronic_risk_scores
        SET risk_score = MIN(100.0, risk_score + 18.0),
            mistake_count = mistake_count + 1,
            updated_at = datetime('now')
        WHERE user_id = ? AND mode = ? AND category = ?
        """,
        (user_id, mode, category),
    )


def apply_review_answer_risk(
    conn: sqlite3.Connection,
    user_id: int,
    mode: str,
    category: str,
    is_correct: bool,
) -> dict:
    """Tekrar sorusu cevabına göre kronik risk puanını günceller."""
    row = _ensure_risk_row(conn, user_id, mode, category)
    before = round(float(row["risk_score"]), 2)

    if is_correct:
        after = max(0.0, round(before - 12.0, 2))
        conn.execute(
            """
            UPDATE chronic_risk_scores
            SET risk_score = ?,
                correct_review_count = correct_review_count + 1,
                updated_at = datetime('now')
            WHERE user_id = ? AND mode = ? AND category = ?
            """,
            (after, user_id, mode, category),
        )
    else:
        after = min(100.0, round(before + 6.0, 2))
        conn.execute(
            """
            UPDATE chronic_risk_scores
            SET risk_score = ?,
                updated_at = datetime('now')
            WHERE user_id = ? AND mode = ? AND category = ?
            """,
            (after, user_id, mode, category),
        )

    return {
        "category": category,
        "before": before,
        "after": after,
        "delta": round(after - before, 2),
    }


def get_chronic_analytics(
    conn: sqlite3.Connection, user_id: int, mode: str
) -> dict:
    """Mod bazında en riskli 3 kategoriyi ve tüm kategorileri döndürür."""
    if mode not in CATEGORIES_BY_MODE:
        raise ValueError(f"Geçersiz mod: {mode}")

    rows = conn.execute(
        """
        SELECT category, risk_score, mistake_count, correct_review_count, updated_at
        FROM chronic_risk_scores
        WHERE user_id = ? AND mode = ?
        ORDER BY risk_score DESC, mistake_count DESC, id ASC
        """,
        (user_id, mode),
    ).fetchall()

    categories = [
        {
            "category": row["category"],
            "risk_score": round(float(row["risk_score"]), 2),
            "mistake_count": int(row["mistake_count"]),
            "correct_review_count": int(row["correct_review_count"]),
            "updated_at": row["updated_at"],
        }
        for row in rows
    ]

    return {
        "mode": mode,
        "weakest_three": categories[:3],
        "all_categories": categories,
    }
