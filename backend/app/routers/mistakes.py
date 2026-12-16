"""Hata kayıtları oluşturma, listeleme ve detay uç noktaları."""

import json
import sqlite3
import struct

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.config import EMBEDDING_DIM
from app.constants import ModeType
from app.db.connection import get_db
from app.db.vector_store import find_similar_mistakes, upsert_mistake_embedding
from app.routers.users import require_user_id
from app.schemas.mistake import (
    MistakeCreate,
    MistakeDetail,
    MistakeSummary,
    SimilarMistakeOut,
    SocraticMessageOut,
)
from app.services.ai_client import generate_embedding
from app.services.risk_service import record_new_mistake_risk
from app.services.socratic_service import create_initial_hint

router = APIRouter(prefix="/api/mistakes", tags=["mistakes"])


def _build_embedding_text(payload: MistakeCreate) -> str:
    """Vektör gömüsü üretimi için hata metnini birleştirir."""
    parts = [payload.title, payload.category, payload.prompt_text]
    if payload.broken_code:
        parts.append(payload.broken_code)
    if payload.user_answer:
        parts.append(payload.user_answer)
    return "\n".join(parts)


def _fetch_socratic_messages(
    conn: sqlite3.Connection, mistake_id: int
) -> list[SocraticMessageOut]:
    rows = conn.execute(
        """
        SELECT id, mistake_id, role, content, hint_level, guiding_question, jailbreak_flagged, created_at
        FROM socratic_messages
        WHERE mistake_id = ?
        ORDER BY id ASC
        """,
        (mistake_id,),
    ).fetchall()
    result: list[SocraticMessageOut] = []
    for row in rows:
        item = dict(row)
        item["jailbreak_flagged"] = bool(item.get("jailbreak_flagged"))
        result.append(SocraticMessageOut(**item))
    return result


def _row_to_detail(
    row: sqlite3.Row,
    socratic_messages: list[SocraticMessageOut],
    similar_mistakes: list[SimilarMistakeOut],
) -> MistakeDetail:
    revealed = bool(row["solution_revealed"])
    options = json.loads(row["options_json"]) if row["options_json"] else None
    return MistakeDetail(
        id=int(row["id"]),
        user_id=int(row["user_id"]),
        mode=row["mode"],
        category=row["category"],
        title=row["title"],
        prompt_text=row["prompt_text"],
        broken_code=row["broken_code"],
        language=row["language"],
        user_answer=row["user_answer"],
        correct_choice=row["correct_choice"],
        user_choice=row["user_choice"],
        options=options,
        image_url=row["image_url"],
        solution_text=row["solution_text"] if revealed else None,
        fixed_code=row["fixed_code"] if revealed else None,
        solution_revealed=revealed,
        current_hint_level=int(row["current_hint_level"]),
        is_resolved=bool(row["is_resolved"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
        socratic_messages=socratic_messages,
        similar_mistakes=similar_mistakes,
    )


@router.get("", response_model=list[MistakeSummary])
def list_mistakes(
    mode: ModeType | None = Query(default=None),
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[MistakeSummary]:
    """Kullanıcının hata kayıtlarını isteğe bağlı mod filtresiyle listeler."""
    if mode is not None:
        rows = conn.execute(
            """
            SELECT id, user_id, mode, category, title,
                   solution_revealed, current_hint_level, is_resolved, created_at
            FROM mistakes
            WHERE user_id = ? AND mode = ?
            ORDER BY created_at DESC, id DESC
            """,
            (user_id, mode),
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT id, user_id, mode, category, title,
                   solution_revealed, current_hint_level, is_resolved, created_at
            FROM mistakes
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            """,
            (user_id,),
        ).fetchall()

    return [
        MistakeSummary(
            id=int(row["id"]),
            user_id=int(row["user_id"]),
            mode=row["mode"],
            category=row["category"],
            title=row["title"],
            solution_revealed=bool(row["solution_revealed"]),
            current_hint_level=int(row["current_hint_level"]),
            is_resolved=bool(row["is_resolved"]),
            created_at=row["created_at"],
        )
        for row in rows
    ]


@router.post("", response_model=MistakeDetail, status_code=status.HTTP_201_CREATED)
def create_mistake(
    payload: MistakeCreate,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> MistakeDetail:
    """Yeni hata kaydı oluşturur, risk puanını günceller ve 1. kademe Sokratik ipucu üretir."""
    options_json = json.dumps(payload.options, ensure_ascii=False) if payload.options else None
    cursor = conn.execute(
        """
        INSERT INTO mistakes (
            user_id, mode, category, title, prompt_text, broken_code, language,
            user_answer, correct_choice, user_choice, options_json, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            payload.mode,
            payload.category,
            payload.title,
            payload.prompt_text,
            payload.broken_code,
            payload.language,
            payload.user_answer,
            payload.correct_choice,
            payload.user_choice,
            options_json,
            payload.image_url,
        ),
    )
    mistake_id = int(cursor.lastrowid)

    record_new_mistake_risk(conn, user_id, payload.mode, payload.category)

    embedding = generate_embedding(_build_embedding_text(payload))
    upsert_mistake_embedding(conn, mistake_id, user_id, payload.mode, embedding)

    create_initial_hint(conn, mistake_id)

    similar_raw = find_similar_mistakes(
        conn,
        user_id=user_id,
        mode=payload.mode,
        query_embedding=embedding,
        exclude_mistake_id=mistake_id,
        limit=3,
    )
    conn.commit()

    row = conn.execute("SELECT * FROM mistakes WHERE id = ?", (mistake_id,)).fetchone()
    messages = _fetch_socratic_messages(conn, mistake_id)
    similar = [SimilarMistakeOut(**item) for item in similar_raw]
    return _row_to_detail(row, messages, similar)


@router.get("/{mistake_id}", response_model=MistakeDetail)
def get_mistake_detail(
    mistake_id: int,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> MistakeDetail:
    """Kullanıcıya ait hata kaydının detayını ve Sokratik mesaj geçmişini döndürür."""
    row = conn.execute(
        "SELECT * FROM mistakes WHERE id = ? AND user_id = ?",
        (mistake_id, user_id),
    ).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hata kaydı bulunamadı.",
        )

    messages = _fetch_socratic_messages(conn, mistake_id)
    similar: list[SimilarMistakeOut] = []

    vec_row = conn.execute(
        "SELECT embedding FROM mistake_embeddings WHERE mistake_id = ?",
        (mistake_id,),
    ).fetchone()
    if vec_row is not None and vec_row["embedding"]:
        raw_bytes: bytes = vec_row["embedding"]
        expected_size = EMBEDDING_DIM * 4
        if len(raw_bytes) == expected_size:
            embedding = list(struct.unpack(f"{EMBEDDING_DIM}f", raw_bytes))
            similar_raw = find_similar_mistakes(
                conn,
                user_id=user_id,
                mode=row["mode"],
                query_embedding=embedding,
                exclude_mistake_id=mistake_id,
                limit=3,
            )
            similar = [SimilarMistakeOut(**item) for item in similar_raw]

    return _row_to_detail(row, messages, similar)
