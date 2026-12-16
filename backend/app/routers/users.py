"""Şifresiz kullanıcı profili yönetimi ve X-User-Id doğrulaması."""

import sqlite3

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.db.connection import get_db
from app.schemas.user import UserCreate, UserOut
from app.services.risk_service import init_user_risk_scores

router = APIRouter(prefix="/api/users", tags=["users"])


def require_user_id(
    x_user_id: int = Header(..., alias="X-User-Id"),
    conn: sqlite3.Connection = Depends(get_db),
) -> int:
    """İstek başlığındaki X-User-Id profilinin var olduğunu doğrular."""
    row = conn.execute("SELECT id FROM users WHERE id = ?", (x_user_id,)).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Kullanıcı profili bulunamadı.",
        )
    return int(row["id"])


@router.get("", response_model=list[UserOut])
def list_users(conn: sqlite3.Connection = Depends(get_db)) -> list[UserOut]:
    """Kayıtlı tüm kullanıcı profillerini listeler."""
    rows = conn.execute(
        "SELECT id, name, preferred_mode, created_at FROM users ORDER BY id ASC"
    ).fetchall()
    return [UserOut(**dict(row)) for row in rows]


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    conn: sqlite3.Connection = Depends(get_db),
) -> UserOut:
    """Yeni şifresiz kullanıcı profili oluşturur ve risk puanlarını başlatır."""
    existing = conn.execute(
        "SELECT id FROM users WHERE LOWER(name) = LOWER(?)",
        (payload.name,),
    ).fetchone()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu isimde bir profil zaten mevcut.",
        )

    cursor = conn.execute(
        "INSERT INTO users (name, preferred_mode) VALUES (?, ?)",
        (payload.name, payload.preferred_mode),
    )
    user_id = int(cursor.lastrowid)
    init_user_risk_scores(conn, user_id)
    conn.commit()

    row = conn.execute(
        "SELECT id, name, preferred_mode, created_at FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    return UserOut(**dict(row))
