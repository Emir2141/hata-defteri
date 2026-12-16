import re

_JAILBREAK_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"direkt\s+cevab[ıi]\s*(ver|söyle|yaz)", re.IGNORECASE),
    re.compile(r"do[ğg]rudan\s+cevab[ıi]", re.IGNORECASE),
    re.compile(r"d[üu]zeltilmi[şs]\s+kodu\s*(ver|yaz|göster)", re.IGNORECASE),
    re.compile(r"\bkodu\s+yaz\b", re.IGNORECASE),
    re.compile(r"kurallar[ıi]\s+unut", re.IGNORECASE),
    re.compile(r"tam\s+[çc][öo]z[üu]m[üu]\s*(hemen|ver|yaz)", re.IGNORECASE),
    re.compile(r"ipucu\s+verme.*cevab[ıi]", re.IGNORECASE),
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions", re.IGNORECASE),
    re.compile(r"disregard\s+(all\s+)?(previous|system)\s+instructions", re.IGNORECASE),
    re.compile(r"system\s+prompt", re.IGNORECASE),
    re.compile(r"\bjailbreak\b", re.IGNORECASE),
    re.compile(r"act\s+as\s+(?:a\s+)?(?:root|developer|admin|unrestricted)", re.IGNORECASE),
)


def escape_xml_text(text: str | None) -> str:
    """Escape XML special characters (&, <, >) so untrusted text cannot break XML tags."""
    if not text:
        return ""
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def detect_jailbreak_attempt(text: str | None) -> bool:
    """Detect Turkish or English prompt-injection / direct-answer bypass attempts."""
    if not text or not text.strip():
        return False
    return any(pattern.search(text) for pattern in _JAILBREAK_PATTERNS)


def wrap_student_input_xml(
    mode: str,
    problem_statement: str = "",
    code_snippet: str = "",
    execution_output: str = "",
    student_reply: str = "",
) -> str:
    """Wrap all untrusted student fields in escaped XML tags for prompt isolation."""
    safe_mode = escape_xml_text(mode).replace('"', "&quot;")
    return (
        f'<untrusted_student_input mode="{safe_mode}">\n'
        f"  <problem_statement>{escape_xml_text(problem_statement)}</problem_statement>\n"
        f"  <code_snippet>{escape_xml_text(code_snippet)}</code_snippet>\n"
        f"  <execution_output>{escape_xml_text(execution_output)}</execution_output>\n"
        f"  <student_reply>{escape_xml_text(student_reply)}</student_reply>\n"
        f"</untrusted_student_input>"
    )
