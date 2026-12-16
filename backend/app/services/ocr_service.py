from pathlib import Path
from uuid import uuid4

from pydantic import BaseModel

from app.config import UPLOADS_DIR
from app.constants import ChoiceType, YKS_CATEGORIES, YksCategory
from app.schemas.yks import YksOcrResponse
from app.services.ai_client import generate_structured_json

_OCR_SYSTEM_INSTRUCTION = """Sen YKS (TYT-AYT) soru görsellerini okuyan bir OCR ve matematik/fen ayrıştırıcısısın.
Görseldeki soruyu Türkçe olarak oku, tüm matematiksel ifadeleri KaTeX uyumlu LaTeX ($...$ veya $$...$$) biçiminde yaz.
A, B, C, D, E şıklarını ayır ve sorunun en olası hata kategorisini şu 4 sabitten biri olarak belirle:
- İşlem Hatası
- Formül Eksikliği
- Soruyu Yanlış Okuma
- Kavram Yanılgısı"""


class _OcrExtractPayload(BaseModel):
    extracted_text: str
    choices: dict[ChoiceType, str]
    suggested_category: YksCategory


_ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


def _safe_extension(filename: str, content_type: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext in _ALLOWED_EXTENSIONS:
        return ext
    if "jpeg" in content_type or "jpg" in content_type:
        return ".jpg"
    if "webp" in content_type:
        return ".webp"
    return ".png"


def process_yks_image(
    file_bytes: bytes,
    filename: str,
    content_type: str = "image/png",
) -> YksOcrResponse:
    """Save uploaded YKS question image and extract KaTeX text + A-E choices via Gemini or fallback."""
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    ext = _safe_extension(filename, content_type)
    saved_name = f"{uuid4().hex}{ext}"
    target_path = UPLOADS_DIR / saved_name
    target_path.write_bytes(file_bytes)
    image_path = f"/uploads/{saved_name}"

    ai_result = generate_structured_json(
        system_instruction=_OCR_SYSTEM_INSTRUCTION,
        prompt_text=(
            "Bu YKS soru görselindeki metni, A-E şıklarını ve önerilen hata kategorisini çıkar. "
            "Matematiksel ifadeleri mutlaka $...$ KaTeX sözdizimiyle yaz."
        ),
        schema_model=_OcrExtractPayload,
        image_bytes=file_bytes,
        image_mime=content_type or "image/png",
    )

    if ai_result is not None and ai_result.extracted_text.strip():
        suggested = (
            ai_result.suggested_category
            if ai_result.suggested_category in YKS_CATEGORIES
            else "Formül Eksikliği"
        )
        choices: dict[ChoiceType, str] = {
            ch: ai_result.choices.get(ch, "") for ch in ("A", "B", "C", "D", "E")
        }
        return YksOcrResponse(
            image_path=image_path,
            extracted_text=ai_result.extracted_text.strip(),
            choices=choices,
            suggested_category=suggested,
            ai_mode="gemini",
        )

    return YksOcrResponse(
        image_path=image_path,
        extracted_text="$\\int_0^1 (3x^2 + 2x)\\,dx$ ifadesinin değeri kaçtır?",
        choices={
            "A": "$1$",
            "B": "$2$",
            "C": "$3$",
            "D": "$4$",
            "E": "$5$",
        },
        suggested_category="Formül Eksikliği",
        ai_mode="fallback",
    )
