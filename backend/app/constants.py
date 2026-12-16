"""Sabit hata taksonomisi, mod tipleri ve doğrulama yardımcıları."""

from typing import Literal

CODE_CATEGORIES = (
    "Döngü Sınırı",
    "İşaret Hatası",
    "Sözdizimi",
    "Mantık/Algoritma",
)

YKS_CATEGORIES = (
    "İşlem Hatası",
    "Formül Eksikliği",
    "Soruyu Yanlış Okuma",
    "Kavram Yanılgısı",
)

CodeCategory = Literal[
    "Döngü Sınırı",
    "İşaret Hatası",
    "Sözdizimi",
    "Mantık/Algoritma",
]

YksCategory = Literal[
    "İşlem Hatası",
    "Formül Eksikliği",
    "Soruyu Yanlış Okuma",
    "Kavram Yanılgısı",
]

ModeType = Literal["code", "yks"]
ChoiceType = Literal["A", "B", "C", "D", "E"]

CATEGORIES_BY_MODE: dict[str, tuple[str, ...]] = {
    "code": CODE_CATEGORIES,
    "yks": YKS_CATEGORIES,
}


def validate_category_for_mode(mode: str, category: str) -> str:
    """Verilen çalışma modu için kategorinin geçerli olduğunu doğrular."""
    allowed = CATEGORIES_BY_MODE.get(mode)
    if allowed is None:
        raise ValueError(f"Geçersiz mod: {mode}")
    if category not in allowed:
        raise ValueError(
            f"'{mode}' modu için geçersiz kategori: '{category}'. "
            f"Geçerli kategoriler: {', '.join(allowed)}"
        )
    return category
