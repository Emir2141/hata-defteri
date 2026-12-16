from typing import Any
from pydantic import BaseModel, Field

from app.constants import ChoiceType, CodeCategory, ModeType, YksCategory


class ReviewGenerateRequest(BaseModel):
    mode: ModeType


class ReviewAnswerIn(BaseModel):
    item_id: int
    selected_choice: ChoiceType


class ReviewSubmitRequest(BaseModel):
    answers: list[ReviewAnswerIn] = Field(default_factory=list)


class ReviewQuizItemOut(BaseModel):
    id: int
    error_category: CodeCategory | YksCategory
    question_text: str
    code_snippet: str | None = None
    choices: dict[ChoiceType, str]
    selected_choice: ChoiceType | None = None
    is_correct: bool | None = None
    correct_choice: ChoiceType | None = None
    explanation: str | None = None


class ReviewQuizOut(BaseModel):
    id: int
    user_id: int
    mode: ModeType
    status: str
    total_questions: int
    score: int | None = None
    weakest_three: list[str] = Field(default_factory=list)
    items: list[ReviewQuizItemOut] = Field(default_factory=list)


class ReviewSubmitOut(BaseModel):
    quiz_id: int
    mode: ModeType
    status: str
    score: int
    total_questions: int
    results: list[ReviewQuizItemOut] = Field(default_factory=list)
    risk_changes: list[dict[str, Any]] = Field(default_factory=list)
    weakest_three: list[Any] = Field(default_factory=list)
