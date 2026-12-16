"""Kullanıcı profili şemaları."""

from pydantic import BaseModel, Field, field_validator

from app.constants import ModeType


class UserCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    preferred_mode: ModeType = "code"

    @field_validator("name")
    @classmethod
    def validate_non_empty_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Profil adı boş olamaz.")
        return cleaned


class UserOut(BaseModel):
    id: int
    name: str
    preferred_mode: ModeType
    created_at: str
