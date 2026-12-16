"""sqlite-vec vektör ekleme ve benzer hata arama işlemleri."""

import sqlite3

import sqlite_vec


def upsert_mistake_embedding(
    conn: sqlite3.Connection,
    mistake_id: int,
    user_id: int,
    mode: str,
    embedding: list[float],
) -> None:
    """Hata kaydının vektör gömüsünü vec0 sanal tablosuna ekler veya günceller."""
    serialized = sqlite_vec.serialize_float32(embedding)
    conn.execute(
        "DELETE FROM mistake_embeddings WHERE mistake_id = ?",
        (mistake_id,),
    )
    conn.execute(
        """
        INSERT INTO mistake_embeddings (mistake_id, user_id, mode, embedding)
        VALUES (?, ?, ?, ?)
        """,
        (mistake_id, user_id, mode, serialized),
    )


def find_similar_mistakes(
    conn: sqlite3.Connection,
    user_id: int,
    mode: str,
    query_embedding: list[float],
    exclude_mistake_id: int | None = None,
    limit: int = 3,
) -> list[dict]:
    """Kullanıcı ve mod bazında en yakın geçmiş hataları döndürür."""
    serialized = sqlite_vec.serialize_float32(query_embedding)
    fetch_k = limit + 1 if exclude_mistake_id is not None else limit

    rows = conn.execute(
        """
        SELECT
            v.mistake_id,
            v.distance,
            m.title,
            m.category,
            m.created_at
        FROM mistake_embeddings v
        JOIN mistakes m ON m.id = v.mistake_id
        WHERE v.embedding MATCH ?
          AND k = ?
          AND v.user_id = ?
          AND v.mode = ?
        ORDER BY v.distance ASC
        """,
        (serialized, fetch_k, user_id, mode),
    ).fetchall()

    results: list[dict] = []
    for row in rows:
        if exclude_mistake_id is not None and row["mistake_id"] == exclude_mistake_id:
            continue
        results.append(
            {
                "id": row["mistake_id"],
                "title": row["title"],
                "category": row["category"],
                "distance": round(float(row["distance"]), 4),
                "created_at": row["created_at"],
            }
        )
        if len(results) >= limit:
            break
    return results
