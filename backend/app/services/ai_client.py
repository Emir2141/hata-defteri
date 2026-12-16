import base64
import hashlib
import math
from typing import TypeVar

from pydantic import BaseModel

from app.config import EMBEDDING_DIM, EMBEDDING_MODEL, GEMINI_API_KEY, GEMINI_MODEL

T = TypeVar("T", bound=BaseModel)


def has_gemini_key() -> bool:
    """Return True if a non-empty Gemini API key is configured."""
    return bool(GEMINI_API_KEY and GEMINI_API_KEY.strip())


def _l2_normalize(vec: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    if norm <= 1e-12:
        if vec:
            vec[0] = 1.0
        return vec
    return [v / norm for v in vec]


def _deterministic_ngram_embedding(text: str, dim: int = EMBEDDING_DIM) -> list[float]:
    """Generate a deterministic, L2-normalized character n-gram hash vector."""
    vec = [0.0] * dim
    cleaned = " ".join((text or "").lower().split())
    if not cleaned:
        vec[0] = 1.0
        return vec

    padded = f"^{cleaned}$"
    for n in (2, 3, 4):
        if len(padded) < n:
            continue
        for i in range(len(padded) - n + 1):
            gram = padded[i : i + n]
            digest = hashlib.blake2b(gram.encode("utf-8"), digest_size=8).digest()
            val = int.from_bytes(digest, "little")
            idx = val % dim
            sign = 1.0 if ((val >> 63) & 1) == 0 else -1.0
            vec[idx] += sign

    return _l2_normalize(vec)


def generate_embedding(text: str) -> list[float]:
    """Generate an embedding via Gemini or deterministic n-gram hash fallback."""
    if has_gemini_key():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=GEMINI_API_KEY)
            response = client.models.embed_content(
                model=EMBEDDING_MODEL,
                contents=text,
                config=types.EmbedContentConfig(output_dimensionality=EMBEDDING_DIM),
            )
            values = list(response.embeddings[0].values)
            if len(values) == EMBEDDING_DIM:
                return _l2_normalize(values)
        except Exception:
            pass

    return _deterministic_ngram_embedding(text, EMBEDDING_DIM)


def _extract_interaction_text(interaction: object) -> str | None:
    output_text = getattr(interaction, "output_text", None)
    if isinstance(output_text, str) and output_text.strip():
        return output_text
    outputs = getattr(interaction, "outputs", None)
    if outputs:
        for item in reversed(outputs):
            text = getattr(item, "text", None)
            if isinstance(text, str) and text.strip():
                return text
    return None


def generate_structured_json(
    system_instruction: str,
    prompt_text: str,
    schema_model: type[T],
    image_bytes: bytes | None = None,
    image_mime: str | None = None,
) -> T | None:
    """Call Gemini Interactions API with structured JSON output, returning None on failure."""
    if not has_gemini_key():
        return None

    try:
        from google import genai

        client = genai.Client(api_key=GEMINI_API_KEY)
        if image_bytes is not None:
            b64_data = base64.b64encode(image_bytes).decode("ascii")
            mime = image_mime or "image/png"
            interaction_input: object = [
                {"type": "text", "text": prompt_text},
                {"type": "image", "data": b64_data, "mime_type": mime},
            ]
        else:
            interaction_input = prompt_text

        interaction = client.interactions.create(
            model=GEMINI_MODEL,
            system_instruction=system_instruction,
            input=interaction_input,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": schema_model.model_json_schema(),
            },
        )
        raw_json = _extract_interaction_text(interaction)
        if not raw_json:
            return None
        return schema_model.model_validate_json(raw_json)
    except Exception:
        return None
