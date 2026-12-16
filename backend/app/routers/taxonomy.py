"""Sabit hata taksonomisi uç noktası."""

from fastapi import APIRouter

from app.constants import CODE_CATEGORIES, YKS_CATEGORIES

router = APIRouter(prefix="/api", tags=["taxonomy"])


@router.get("/taxonomy")
def get_taxonomy() -> dict[str, list[str]]:
    """Kod ve YKS modları için sabit hata kategorilerini döndürür."""
    return {
        "code": list(CODE_CATEGORIES),
        "yks": list(YKS_CATEGORIES),
    }
