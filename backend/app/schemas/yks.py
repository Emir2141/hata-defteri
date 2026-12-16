from typing import Literal
from pydantic import BaseModel

from app.constants import ChoiceType, YksCategory


class YksOcrResponse(BaseModel):
    image_path: str
    extracted_text: str
    choices: dict[ChoiceType, str]
    suggested_category: YksCategory
    ai_mode: Literal["gemini", "fallback"]
