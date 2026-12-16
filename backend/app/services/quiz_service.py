import json
import sqlite3
from typing import Any

from pydantic import BaseModel

from app.constants import CODE_CATEGORIES, ChoiceType, CodeCategory, ModeType, YKS_CATEGORIES, YksCategory
from app.schemas.review import ReviewAnswerIn
from app.services.ai_client import generate_structured_json
from app.services.risk_service import apply_review_answer_risk, get_chronic_analytics

_QUIZ_SYSTEM_INSTRUCTION = """Sen Hata Defteri uygulamasının adaptif tekrar sınavı üreticisisin.
Öğrencinin en zayıf 3 kategorisinden 2 + 2 + 1 dağılımıyla toplam 5 adet Türkçe çoktan seçmeli soru üret.
- YKS modunda matematik/fen ifadelerini KaTeX uyumlu $...$ ile yaz ve A-E şıkları ver.
- Kod modunda her soruda kısa bir Python code_snippet ver ve A-D veya A-E şıkları ver."""


class _GeneratedQuestion(BaseModel):
    error_category: CodeCategory | YksCategory
    question_text: str
    code_snippet: str | None = None
    choices: dict[ChoiceType, str]
    correct_choice: ChoiceType
    explanation: str


class _GeneratedQuizPayload(BaseModel):
    questions: list[_GeneratedQuestion]


_CODE_QUESTION_BANK: dict[str, list[dict[str, Any]]] = {
    "Döngü Sınırı": [
        {
            "question_text": "Aşağıdaki Python kodu çalıştırıldığında hangi hata veya çıktı oluşur?",
            "code_snippet": "nums = [10, 20, 30]\nfor i in range(len(nums) + 1):\n    print(nums[i])",
            "choices": {
                "A": "10, 20, 30 yazdırır ve sorunsuz biter",
                "B": "IndexError: list index out of range hatası verir",
                "C": "Sadece 10 ve 20 yazdırır",
                "D": "Sonsuz döngüye girer",
            },
            "correct_choice": "B",
            "explanation": "len(nums) değeri 3'tür; range(4) ise 0, 1, 2, 3 üretir ve nums[3] sınır dışıdır.",
        },
        {
            "question_text": "Dizinin son elemanını da dahil etmek için boş bırakılan yere hangi ifade gelmelidir?",
            "code_snippet": "arr = [4, 7, 9, 12]\ni = 0\nwhile ____:\n    print(arr[i])\n    i += 1",
            "choices": {
                "A": "i < len(arr) - 1",
                "B": "i <= len(arr)",
                "C": "i < len(arr)",
                "D": "i > len(arr)",
            },
            "correct_choice": "C",
            "explanation": "Geçerli indeksler 0 ile len(arr) - 1 arasındadır; bu nedenle i < len(arr) kullanılmalıdır.",
        },
        {
            "question_text": "Aşağıdaki döngü kaç kez çalışır?",
            "code_snippet": "toplam = 0\nfor k in range(2, 10, 3):\n    toplam += 1",
            "choices": {"A": "2", "B": "3", "C": "4", "D": "5"},
            "correct_choice": "B",
            "explanation": "range(2, 10, 3) sırasıyla 2, 5 ve 8 değerlerini üretir; yani 3 kez çalışır.",
        },
    ],
    "İşaret Hatası": [
        {
            "question_text": "Aşağıdaki fonksiyonun döndürdüğü değer nedir?",
            "code_snippet": "def delta(a, b):\n    return -(a - b)\n\nprint(delta(3, 8))",
            "choices": {"A": "-5", "B": "5", "C": "-11", "D": "11"},
            "correct_choice": "B",
            "explanation": "-(3 - 8) = -(-5) = 5 olur.",
        },
        {
            "question_text": "Geri sayım yapan fonksiyonda sonsuz döngüye girmemek için hangi düzeltme yapılmalıdır?",
            "code_snippet": "def geri_say(n):\n    while n > 0:\n        print(n)\n        n += 1",
            "choices": {
                "A": "n += 1 yerine n -= 1 yazılmalı",
                "B": "while n > 0 yerine while n >= 0 yazılmalı",
                "C": "n += 1 yerine n *= -1 yazılmalı",
                "D": "print(n) satırı silinmeli",
            },
            "correct_choice": "A",
            "explanation": "Geri sayımda n değeri artırılmak yerine azaltılmalıdır (n -= 1).",
        },
        {
            "question_text": "Kod çalıştırıldığında `bakiye` değişkeninin son değeri kaç olur?",
            "code_snippet": "bakiye = 100\nharcama = 35\nbakiye = bakiye - (-harcama)\nprint(bakiye)",
            "choices": {"A": "65", "B": "135", "C": "-65", "D": "35"},
            "correct_choice": "B",
            "explanation": "Eksi ile eksinin çarpımı artı olduğundan 100 - (-35) = 135 hesaplanır.",
        },
    ],
    "Sözdizimi": [
        {
            "question_text": "Aşağıdaki Python kodundaki sözdizimi hatası hangi satırdadır?",
            "code_snippet": "def kontrol(x):\n    if x == 10\n        return True\n    return False",
            "choices": {
                "A": "1. satırda parantez eksik",
                "B": "2. satırda iki nokta üst üste (:) eksik",
                "C": "3. satırda return yanlış yazılmış",
                "D": "4. satırda girinti olmamalı",
            },
            "correct_choice": "B",
            "explanation": "Python'da if koşulunun sonunda mutlaka ':' bulunmalıdır.",
        },
        {
            "question_text": "Eşitlik kontrolü yapmak isteyen geliştiricinin kodu neden SyntaxError verir?",
            "code_snippet": "x = 5\nif x = 5:\n    print('Eşit')",
            "choices": {
                "A": "x değişkeni string olmalıydı",
                "B": "Koşul içinde atama (=) yerine karşılaştırma (==) kullanılmalıydı",
                "C": "print içinde çift tırnak kullanılmalıydı",
                "D": "if bloğu parantez içine alınmalıydı",
            },
            "correct_choice": "B",
            "explanation": "Python'da '=' atama, '==' ise eşitlik karşılaştırma operatörüdür.",
        },
        {
            "question_text": "Hangi satırda girinti (IndentationError) hatası oluşur?",
            "code_snippet": "for i in range(3):\nprint(i)",
            "choices": {
                "A": "1. satırda",
                "B": "2. satırda girinti olmadığı için",
                "C": "range(3) yanlış olduğu için",
                "D": "Hata oluşmaz",
            },
            "correct_choice": "B",
            "explanation": "for bloğunun altındaki gövde en az bir seviye (genellikle 4 boşluk) girintilenmelidir.",
        },
    ],
    "Mantık/Algoritma": [
        {
            "question_text": "Listedeki en büyük sayıyı bulmak isteyen kod neden negatif sayılarda yanlış çalışır?",
            "code_snippet": "def en_buyuk(nums):\n    m = 0\n    for x in nums:\n        if x > m:\n            m = x\n    return m",
            "choices": {
                "A": "Döngü tersten başlamalıydı",
                "B": "m = 0 yerine m = nums[0] ile başlatılmalıydı",
                "C": "x > m yerine x < m yazılmalıydı",
                "D": "return döngü içinde olmalıydı",
            },
            "correct_choice": "B",
            "explanation": "Tüm elemanlar negatifse m=0 başlangıç değeri gerçek maksimumdan büyük kalır.",
        },
        {
            "question_text": "Çift sayıların toplamını hesaplaması beklenen kod neden hep 0 döndürür?",
            "code_snippet": "def cift_toplam(nums):\n    toplam = 0\n    for x in nums:\n        if x % 2 == 0:\n            toplam = x\n    return toplam",
            "choices": {
                "A": "toplam = x yerine toplam += x yazılmalı",
                "B": "x % 2 == 1 kontrol edilmeli",
                "C": "toplam = 1 ile başlamalı",
                "D": "return silinmeli",
            },
            "correct_choice": "A",
            "explanation": "toplam = x her seferinde önceki toplamı ezer; biriktirmek için toplam += x gerekir.",
        },
        {
            "question_text": "Bir listede hedef eleman bulunduğunda gereksiz kontrolü durdurmak için ne eklenmelidir?",
            "code_snippet": "bulundu = False\nfor x in veri:\n    if x == hedef:\n        bulundu = True\n    else:\n        bulundu = False",
            "choices": {
                "A": "else bloğu kaldırılmalı ve bulundu = True sonrası break konmalı",
                "B": "bulundu = True başlangıçta verilmeli",
                "C": "for yerine if kullanılmalı",
                "D": "hedef = None yapılmalı",
            },
            "correct_choice": "A",
            "explanation": "else bloğu hedef bulunduktan sonraki elemanlarda bulundu'yu tekrar False yapar.",
        },
    ],
}

_YKS_QUESTION_BANK: dict[str, list[dict[str, Any]]] = {
    "İşlem Hatası": [
        {
            "question_text": "$(-2)^3 + (-3)^2 - (-1)^4$ işleminin sonucu kaçtır?",
            "choices": {"A": "$-2$", "B": "$0$", "C": "$2$", "D": "$4$", "E": "$6$"},
            "correct_choice": "B",
            "explanation": "$(-2)^3 = -8$, $(-3)^2 = 9$ ve $(-1)^4 = 1$ olduğundan $-8 + 9 - 1 = 0$ bulunur.",
        },
        {
            "question_text": "$\\frac{1}{2} - \\frac{1}{3} \\div \\frac{2}{9}$ işleminin sonucu kaçtır?",
            "choices": {"A": "$-1$", "B": "$-\\frac{1}{2}$", "C": "$0$", "D": "$\\frac{1}{2}$", "E": "$1$"},
            "correct_choice": "A",
            "explanation": "Önce bölme yapılır: $\\frac{1}{3} \\cdot \\frac{9}{2} = \\frac{3}{2}$. Ardından $\\frac{1}{2} - \\frac{3}{2} = -1$.",
        },
        {
            "question_text": "$3x - 2(x - 4) = 15$ denklemini sağlayan $x$ değeri kaçtır?",
            "choices": {"A": "$5$", "B": "$6$", "C": "$7$", "D": "$8$", "E": "$9$"},
            "correct_choice": "C",
            "explanation": "$3x - 2x + 8 = 15 \\Rightarrow x + 8 = 15 \\Rightarrow x = 7$.",
        },
    ],
    "Formül Eksikliği": [
        {
            "question_text": "$\\int_0^2 (3x^2 + 2)\\,dx$ belirli integralinin değeri kaçtır?",
            "choices": {"A": "$8$", "B": "$10$", "C": "$12$", "D": "$14$", "E": "$16$"},
            "correct_choice": "C",
            "explanation": "İlkel fonksiyon $x^3 + 2x$ olur. $2^3 + 2(2) - 0 = 8 + 4 = 12$.",
        },
        {
            "question_text": "Bir kenarı $6\\text{ cm}$ ve bu kenara ait yüksekliği $4\\text{ cm}$ olan üçgenin alanı kaç $\\text{cm}^2$'dir?",
            "choices": {"A": "$10$", "B": "$12$", "C": "$16$", "D": "$20$", "E": "$24$"},
            "correct_choice": "B",
            "explanation": "Üçgenin alanı $\\frac{\\text{taban} \\cdot \\text{yükseklik}}{2} = \\frac{6 \\cdot 4}{2} = 12$ olur.",
        },
        {
            "question_text": "$\\log_2(8) + \\log_3(9)$ toplamı kaçtır?",
            "choices": {"A": "$3$", "B": "$4$", "C": "$5$", "D": "$6$", "E": "$7$"},
            "correct_choice": "C",
            "explanation": "$\\log_2(2^3) = 3$ ve $\\log_3(3^2) = 2$ olduğundan $3 + 2 = 5$.",
        },
    ],
    "Soruyu Yanlış Okuma": [
        {
            "question_text": "$2x - 3 = 7$ olduğuna göre $3x + 1$ ifadesinin değeri kaçtır?",
            "choices": {"A": "$5$", "B": "$10$", "C": "$14$", "D": "$16$", "E": "$19$"},
            "correct_choice": "D",
            "explanation": "Soru $x$'i değil $3x+1$'i sormaktadır: $x = 5 \\Rightarrow 3(5) + 1 = 16$.",
        },
        {
            "question_text": "$x$ ve $y$ birbirinden **farklı** pozitif tam sayılar olmak üzere $x + y = 8$ ise $x \\cdot y$ çarpımı **en çok** kaçtır?",
            "choices": {"A": "$12$", "B": "$14$", "C": "$15$", "D": "$16$", "E": "$18$"},
            "correct_choice": "C",
            "explanation": "'Farklı' koşulu nedeniyle $4 \\cdot 4 = 16$ alınamaz; en büyük çarpım $3 \\cdot 5 = 15$'tir.",
        },
        {
            "question_text": "$f(x) = x^2 - 4$ fonksiyonunun grafiği $y$ eksenini hangi noktada keser?",
            "choices": {"A": "$(-2, 0)$", "B": "$(2, 0)$", "C": "$(0, 4)$", "D": "$(0, -4)$", "E": "$(4, 0)$"},
            "correct_choice": "D",
            "explanation": "$y$ eksenini kestiği nokta için $x = 0$ yazılır: $f(0) = -4$, yani $(0, -4)$.",
        },
    ],
    "Kavram Yanılgısı": [
        {
            "question_text": "$x$ bir gerçel sayı ve $x^2 < 9$ eşitsizliği veriliyor. $x$'in alabileceği tam sayı değerleri kaç tanedir?",
            "choices": {"A": "$2$", "B": "$3$", "C": "$4$", "D": "$5$", "E": "$6$"},
            "correct_choice": "D",
            "explanation": "$x^2 < 9 \\Rightarrow -3 < x < 3$ olur. Tam sayılar $\\{-2, -1, 0, 1, 2\\}$ yani 5 tanedir.",
        },
        {
            "question_text": "$\\sqrt{(-5)^2}$ ifadesinin sonucu aşağıdakilerden hangisidir?",
            "choices": {"A": "$-5$", "B": "$5$", "C": "$\\pm 5$", "D": "$25$", "E": "Tanımsız"},
            "correct_choice": "B",
            "explanation": "Çift dereceli kök $\\sqrt{a^2} = |a|$ olduğundan $\\sqrt{(-5)^2} = |-5| = 5$'tir.",
        },
        {
            "question_text": "$\\frac{x^2 - 9}{x - 3} = 0$ denkleminin çözüm kümesi aşağıdakilerden hangisidir?",
            "choices": {"A": "$\\{-3, 3\\}$", "B": "$\\{3\\}$", "C": "$\\{-3\\}$", "D": "$\\emptyset$", "E": "$\\mathbb{R}$"},
            "correct_choice": "C",
            "explanation": "$x = 3$ paydayı sıfır yaptığı için tanımsızdır; tek çözüm $x = -3$'tür.",
        },
    ],
}


def _extract_weakest_three(analytics: dict[str, Any], mode: ModeType) -> list[str]:
    raw_list = analytics.get("weakest_three") or []
    categories: list[str] = []
    for entry in raw_list:
        if isinstance(entry, str):
            cat = entry
        elif isinstance(entry, dict):
            cat = str(entry.get("category") or entry.get("error_category") or "")
        else:
            cat = ""
        if cat and cat not in categories:
            categories.append(cat)

    defaults = list(CODE_CATEGORIES if mode == "code" else YKS_CATEGORIES)
    for cat in defaults:
        if len(categories) >= 3:
            break
        if cat not in categories:
            categories.append(cat)
    return categories[:3]


def _select_fallback_questions(mode: ModeType, targets: list[str]) -> list[_GeneratedQuestion]:
    bank = _CODE_QUESTION_BANK if mode == "code" else _YKS_QUESTION_BANK
    used_indices: dict[str, int] = {}
    questions: list[_GeneratedQuestion] = []

    for cat in targets:
        pool = bank.get(cat) or next(iter(bank.values()))
        idx = used_indices.get(cat, 0)
        q_data = pool[idx % len(pool)]
        used_indices[cat] = idx + 1
        questions.append(
            _GeneratedQuestion(
                error_category=cat,  # type: ignore[arg-type]
                question_text=q_data["question_text"],
                code_snippet=q_data.get("code_snippet"),
                choices=q_data["choices"],
                correct_choice=q_data["correct_choice"],
                explanation=q_data["explanation"],
            )
        )
    return questions


def _format_quiz_items(rows: list[sqlite3.Row], include_answers: bool) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for row in rows:
        item_dict = dict(row)
        choices = json.loads(item_dict["options_json"])
        is_correct_raw = item_dict.get("is_correct")
        is_correct = None if is_correct_raw is None else bool(is_correct_raw)
        items.append(
            {
                "id": item_dict["id"],
                "error_category": item_dict["category"],
                "question_text": item_dict["question_text"],
                "code_snippet": item_dict.get("starter_code"),
                "choices": choices,
                "selected_choice": item_dict.get("user_answer"),
                "is_correct": is_correct,
                "correct_choice": item_dict["correct_answer"] if include_answers else None,
                "explanation": item_dict["explanation"] if include_answers else None,
            }
        )
    return items


def generate_mini_quiz(conn: sqlite3.Connection, user_id: int, mode: ModeType) -> dict[str, Any]:
    """Generate a 5-question mini quiz (2 + 2 + 1) from the user's weakest 3 categories."""
    analytics = get_chronic_analytics(conn, user_id, mode)
    weakest_three = _extract_weakest_three(analytics, mode)
    target_categories = [
        weakest_three[0],
        weakest_three[0],
        weakest_three[1],
        weakest_three[1],
        weakest_three[2],
    ]

    ai_payload = generate_structured_json(
        system_instruction=_QUIZ_SYSTEM_INSTRUCTION,
        prompt_text=(
            f"Çalışma modu: {mode}\n"
            f"En zayıf 3 kategori: {weakest_three}\n"
            f"Soru sırasına göre hedef kategoriler (2+2+1): {target_categories}\n"
            "Tam olarak 5 benzersiz çoktan seçmeli soru üret."
        ),
        schema_model=_GeneratedQuizPayload,
    )

    if ai_payload is not None and len(ai_payload.questions) == 5:
        questions = ai_payload.questions
    else:
        questions = _select_fallback_questions(mode, target_categories)

    cursor = conn.execute(
        """
        INSERT INTO review_quizzes (user_id, mode, status, total_questions)
        VALUES (?, ?, 'active', 5)
        """,
        (user_id, mode),
    )
    quiz_id = int(cursor.lastrowid)

    for order_idx, q in enumerate(questions, start=1):
        conn.execute(
            """
            INSERT INTO review_quiz_items (
                quiz_id, question_order, category, question_text,
                starter_code, options_json, correct_answer, explanation
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                quiz_id,
                order_idx,
                q.error_category,
                q.question_text,
                q.code_snippet if mode == "code" else None,
                json.dumps(q.choices, ensure_ascii=False),
                q.correct_choice,
                q.explanation,
            ),
        )
    conn.commit()

    item_rows = conn.execute(
        "SELECT * FROM review_quiz_items WHERE quiz_id = ? ORDER BY question_order ASC",
        (quiz_id,),
    ).fetchall()

    return {
        "id": quiz_id,
        "user_id": user_id,
        "mode": mode,
        "status": "active",
        "total_questions": len(item_rows),
        "score": None,
        "weakest_three": weakest_three,
        "items": _format_quiz_items(item_rows, include_answers=False),
    }


def get_mini_quiz(conn: sqlite3.Connection, user_id: int, quiz_id: int) -> dict[str, Any]:
    """Fetch a review quiz and its items for the given user."""
    quiz = conn.execute(
        "SELECT * FROM review_quizzes WHERE id = ? AND user_id = ?",
        (quiz_id, user_id),
    ).fetchone()
    if quiz is None:
        raise LookupError("Tekrar sınavı bulunamadı.")

    quiz_dict = dict(quiz)
    item_rows = conn.execute(
        "SELECT * FROM review_quiz_items WHERE quiz_id = ? ORDER BY question_order ASC",
        (quiz_id,),
    ).fetchall()

    analytics = get_chronic_analytics(conn, user_id, quiz_dict["mode"])
    weakest_three = _extract_weakest_three(analytics, quiz_dict["mode"])
    is_completed = quiz_dict["status"] == "completed"

    return {
        "id": quiz_dict["id"],
        "user_id": quiz_dict["user_id"],
        "mode": quiz_dict["mode"],
        "status": quiz_dict["status"],
        "total_questions": quiz_dict["total_questions"],
        "score": quiz_dict.get("score"),
        "weakest_three": weakest_three,
        "items": _format_quiz_items(item_rows, include_answers=is_completed),
    }


def submit_mini_quiz(
    conn: sqlite3.Connection,
    user_id: int,
    quiz_id: int,
    answers: list[ReviewAnswerIn],
) -> dict[str, Any]:
    """Grade quiz answers, update chronic risk scores persistently, and mark quiz completed."""
    quiz = conn.execute(
        "SELECT * FROM review_quizzes WHERE id = ? AND user_id = ?",
        (quiz_id, user_id),
    ).fetchone()
    if quiz is None:
        raise LookupError("Tekrar sınavı bulunamadı.")

    quiz_dict = dict(quiz)
    mode: ModeType = quiz_dict["mode"]
    item_rows = conn.execute(
        "SELECT * FROM review_quiz_items WHERE quiz_id = ? ORDER BY question_order ASC",
        (quiz_id,),
    ).fetchall()

    answer_map = {ans.item_id: ans.selected_choice for ans in answers}
    risk_changes: list[dict[str, Any]] = []
    score = 0

    for row in item_rows:
        item = dict(row)
        item_id = int(item["id"])
        selected = answer_map.get(item_id)
        if selected is None:
            continue

        is_correct = selected == item["correct_answer"]
        if is_correct:
            score += 1

        conn.execute(
            """
            UPDATE review_quiz_items
            SET user_answer = ?, is_correct = ?, answered_at = datetime('now')
            WHERE id = ? AND quiz_id = ?
            """,
            (selected, 1 if is_correct else 0, item_id, quiz_id),
        )

        risk_delta = apply_review_answer_risk(
            conn,
            user_id,
            mode,
            item["category"],
            is_correct,
        )
        if isinstance(risk_delta, dict):
            change_entry = dict(risk_delta)
        else:
            change_entry = {"result": risk_delta}
        change_entry.setdefault("category", item["category"])
        change_entry.setdefault("is_correct", is_correct)
        risk_changes.append(change_entry)

    conn.execute(
        """
        UPDATE review_quizzes
        SET status = 'completed',
            score = ?,
            completed_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
        """,
        (score, quiz_id, user_id),
    )
    conn.commit()

    updated_items = conn.execute(
        "SELECT * FROM review_quiz_items WHERE quiz_id = ? ORDER BY question_order ASC",
        (quiz_id,),
    ).fetchall()
    analytics = get_chronic_analytics(conn, user_id, mode)
    weakest_three = analytics.get("weakest_three") or _extract_weakest_three(analytics, mode)

    return {
        "quiz_id": quiz_id,
        "mode": mode,
        "status": "completed",
        "score": score,
        "total_questions": len(updated_items),
        "results": _format_quiz_items(updated_items, include_answers=True),
        "risk_changes": risk_changes,
        "weakest_three": weakest_three,
    }
