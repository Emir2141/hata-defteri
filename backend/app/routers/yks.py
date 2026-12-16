from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.routers.users import require_user_id
from app.schemas.yks import YksOcrResponse
from app.services.ocr_service import process_yks_image

router = APIRouter(prefix="/api/yks", tags=["yks"])


@router.post("/ocr", response_model=YksOcrResponse)
async def yks_ocr_upload(
    file: UploadFile = File(...),
    user_id: int = Depends(require_user_id),
) -> YksOcrResponse:
    """Upload a YKS question image and extract KaTeX text + A-E choices."""
    _ = user_id
    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Yüklenen görsel dosyası boş olamaz.",
        )

    return process_yks_image(
        file_bytes=file_bytes,
        filename=file.filename or "question.png",
        content_type=file.content_type or "image/png",
    )
