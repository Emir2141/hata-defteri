"""Hata kaydı ve Sokratik mesaj şemaları."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.constants import ChoiceType, ModeType, validate_category_for_mode


class SimilarMistakeOut(BaseModel):
    id: int
    title: str
    category: str
    distance: float
    created_at: str


class SocraticMessageOut(BaseModel):
    id: int
    mistake_id: int
    role: Literal["user", "assistant"]
    content: str
    hint_level: int | None = None
    guiding_question: str | None = None
    jailbreak_flagged: bool = False
    created_at: str


class MistakeCreate(BaseModel):
    mode: ModeType
    category: str
    title: str = Field(..., min_length=1, max_length=200)
    prompt_text: str = Field(..., min_length=1)
    broken_code: str | None = None
    language: str = "python"
    user_answer: str | None = None
    correct_choice: ChoiceType | None = None
    user_choice: ChoiceType | None = None
    options: dict[str, str] | None = None
    image_url: str | None = None

    @field_validator("title", "prompt_text")
    @classmethod
    def validate_non_empty_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Bu alan boş olamaz.")
        return cleaned

    @model_validator(mode="after")
    def check_mode_category(self) -> "MistakeCreate":
        validate_category_for_mode(self.mode, self.category)
        return self


class MistakeSummary(BaseModel):
    id: int
    user_id: int
    mode: ModeType
    category: str
    title: str
    solution_revealed: bool
    current_hint_level: int
    is_resolved: bool
    created_at: str


class MistakeDetail(BaseModel):
    id: int
    user_id: int
    mode: ModeType
    category: str
    title: str
    prompt_text: str
    broken_code: str | None = None
    language: str | None = None
    user_answer: str | None = None
    correct_choice: ChoiceType | None = None
    user_choice: ChoiceType | None = None
    options: dict[str, str] | None = None
    image_url: str | None = None
    solution_text: str | None = None
    fixed_code: str | None = None
    solution_revealed: bool
    current_hint_level: int
    is_resolved: bool
    created_at: str
    updated_at: str
    socratic_messages: list[SocraticMessageOut] = Field(default_factory=list)
    similar_mistakes: list[SimilarMistakeOut] = Field(default_factory=list)
