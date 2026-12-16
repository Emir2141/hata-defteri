import sqlite3
from fastapi import APIRouter, Depends, HTTPException, status

from app.db.connection import get_db
from app.routers.users import require_user_id
from app.schemas.socratic import HintRequest, RevealSolutionResponse, SocraticHintEnvelope
from app.services.socratic_service import generate_next_hint, reveal_solution

router = APIRouter(prefix="/api/mistakes", tags=["socratic"])


@router.post("/{mistake_id}/hint", response_model=SocraticHintEnvelope)
def request_socratic_hint(
    mistake_id: int,
    payload: HintRequest,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Submit a student reply or advance the Socratic hint level (1 -> 2 -> 3)."""
    try:
        return generate_next_hint(conn, user_id, mistake_id, payload)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/{mistake_id}/reveal-solution", response_model=RevealSolutionResponse)
def reveal_mistake_solution(
    mistake_id: int,
    user_id: int = Depends(require_user_id),
    conn: sqlite3.Connection = Depends(get_db),
) -> RevealSolutionResponse:
    """Explicitly reveal and persist the full solution for a mistake."""
    try:
        return reveal_solution(conn, user_id, mistake_id)
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
