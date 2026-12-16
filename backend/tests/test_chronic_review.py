import sqlite3
from fastapi.testclient import TestClient

from app.services.risk_service import get_chronic_analytics


def _extract_risk_map(analytics: dict) -> dict[str, float]:
    """Normalize risk scores from analytics regardless of exact dict key naming."""
    risk_map: dict[str, float] = {}
    for key in ("categories", "risk_scores", "scores", "weakest_three"):
        entries = analytics.get(key)
        if isinstance(entries, list):
            for entry in entries:
                if isinstance(entry, dict):
                    cat = entry.get("category") or entry.get("error_category")
                    score = (
                        entry.get("risk_score")
                        if entry.get("risk_score") is not None
                        else entry.get("score")
                    )
                    if cat and score is not None:
                        risk_map[str(cat)] = float(score)
        elif isinstance(entries, dict):
            for cat, score in entries.items():
                if isinstance(score, (int, float)):
                    risk_map[str(cat)] = float(score)
    return risk_map


def test_chronic_risk_increases_and_drops_on_correct_review(
    client: TestClient,
    db_conn: sqlite3.Connection,
) -> None:
    """Verify mistake creation raises risk, 5-question quiz generates, and correct answers lower risk persistently."""
    user_resp = client.post("/api/users", json={"name": "Zeynep"})
    assert user_resp.status_code in (200, 201)
    user_id = int(user_resp.json()["id"])
    headers = {"X-User-Id": str(user_id)}

    # Create two YKS mistakes so chronic risk rises above 0
    for idx, cat in enumerate(("İşlem Hatası", "Formül Eksikliği"), start=1):
        m_resp = client.post(
            "/api/mistakes",
            headers=headers,
            json={
                "mode": "yks",
                "category": cat,
                "title": f"YKS Hata {idx}",
                "prompt_text": "$\\int_0^1 x^2\\,dx$ sorusunda hata yaptım.",
            },
        )
        assert m_resp.status_code in (200, 201)

    before_analytics = get_chronic_analytics(db_conn, user_id, "yks")
    before_risks = _extract_risk_map(before_analytics)
    assert before_risks.get("İşlem Hatası", 0.0) > 0.0
    assert before_risks.get("Formül Eksikliği", 0.0) > 0.0

    # Generate 5-question mini quiz
    gen_resp = client.post("/api/reviews/generate", headers=headers, json={"mode": "yks"})
    assert gen_resp.status_code == 200
    quiz_data = gen_resp.json()
    quiz_id = int(quiz_data["id"])
    assert quiz_data["total_questions"] == 5
    assert len(quiz_data["items"]) == 5

    # Read correct answers from DB to simulate a student answering all 5 correctly
    db_items = db_conn.execute(
        "SELECT id, correct_answer FROM review_quiz_items WHERE quiz_id = ? ORDER BY question_order ASC",
        (quiz_id,),
    ).fetchall()
    answers_payload = [
        {"item_id": int(row["id"]), "selected_choice": row["correct_answer"]}
        for row in db_items
    ]

    submit_resp = client.post(
        f"/api/reviews/{quiz_id}/submit",
        headers=headers,
        json={"answers": answers_payload},
    )
    assert submit_resp.status_code == 200
    submit_data = submit_resp.json()
    assert submit_data["status"] == "completed"
    assert submit_data["score"] == 5
    assert len(submit_data["risk_changes"]) == 5

    # Verify risk decreased and persisted in SQLite
    after_analytics = get_chronic_analytics(db_conn, user_id, "yks")
    after_risks = _extract_risk_map(after_analytics)

    # At least the weakest categories targeted in the 2+2+1 quiz must have dropped
    first_target = quiz_data["items"][0]["error_category"]
    assert after_risks[first_target] < before_risks[first_target]
