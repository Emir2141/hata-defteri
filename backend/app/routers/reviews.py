import sqlite3
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.constants import ModeType
from app.db.connection import get_db
from app.routers.users import require_user_id
from app.schemas.review import (
    ReviewGenerateRequest,
    ReviewQuizOut,
    ReviewSubmitOut,
    ReviewSubmitRequest,
)
from app.services.quiz_service import generate_mini_quiz, get_mini_quiz, submit_mini_quiz
from app.services.risk_service import get_chronic_analytics

router = APIRouter(prefix="/api/reviews", tags=["reviews"])
analytics_router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@analytics_router.get("/chronic")
def read_chronic_analytics(
    mode: ModeType = Query(default="code"),
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Kullanıcının aktif moddaki en zayıf 3 kategorisini ve tüm risk puanlarını döndürür."""
    return get_chronic_analytics(conn, user_id, mode)


@router.post("/generate", response_model=ReviewQuizOut)
def generate_review_quiz(
    payload: ReviewGenerateRequest,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Generate a 5-question mini quiz from the user's weakest 3 categories."""
    return generate_mini_quiz(conn, user_id, payload.mode)


@router.get("/{quiz_id}", response_model=ReviewQuizOut)
def fetch_review_quiz(
    quiz_id: int,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Retrieve a previously generated mini quiz."""
    try:
        return get_mini_quiz(conn, user_id, quiz_id)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/{quiz_id}/submit", response_model=ReviewSubmitOut)
def submit_review_quiz(
    quiz_id: int,
    payload: ReviewSubmitRequest,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Submit answers for a mini quiz and persist chronic risk score updates."""
    try:
        return submit_mini_quiz(conn, user_id, quiz_id, payload.answers)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
