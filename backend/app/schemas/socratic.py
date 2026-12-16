from typing import Literal
from pydantic import BaseModel, Field

from app.constants import CodeCategory, YksCategory


class SocraticHintResponse(BaseModel):
    hint_level: Literal[1, 2, 3]
    hint_text: str
    guiding_question: str
    error_category: CodeCategory | YksCategory
    jailbreak_detected: bool = False


class HintRequest(BaseModel):
    student_message: str = ""
    code_snippet: str | None = None
    execution_output: str | None = None
    request_next_level: bool = False


class RevealSolutionResponse(BaseModel):
    mistake_id: int
    solution_revealed: bool = True
    solution_text: str
    fixed_code: str | None = None


class SocraticMessageOut(BaseModel):
    id: int
    mistake_id: int
    role: str
    content: str
    hint_level: int | None = None
    guiding_question: str | None = None
    jailbreak_flagged: bool = False
    created_at: str | None = None


class SocraticHintEnvelope(BaseModel):
    hint: SocraticHintResponse
    messages: list[SocraticMessageOut] = Field(default_factory=list)
    current_hint_level: int
