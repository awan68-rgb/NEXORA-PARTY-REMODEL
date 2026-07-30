"""Model score — histori lengkap tiap trial disimpan; Arena butuh skor TERBARU
per trial dalam sesi berjalan, papan skor admin butuh skor TERBAIK per pemain."""
import time

from ..db import db_cursor

VALID_KEYS = ["numeric", "logic", "memory", "spatial"]
EMPTY_SCORES = {"numeric": None, "logic": None, "memory": None, "spatial": None}


def get_latest_scores(session_id: str) -> dict:
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT trial_key, score FROM scores
            WHERE session_id = ? AND id IN (
                SELECT MAX(id) FROM scores WHERE session_id = ? GROUP BY trial_key
            )
            """,
            (session_id, session_id),
        )
        rows = cur.fetchall()
    result = dict(EMPTY_SCORES)
    for row in rows:
        result[row["trial_key"]] = row["score"]
    return result


def save_score(session_id: str, player_name: str, trial_key: str, score: int) -> dict:
    if trial_key not in VALID_KEYS:
        raise ValueError(f"trialKey tidak valid: {trial_key}")
    with db_cursor() as cur:
        cur.execute(
            "INSERT INTO scores (session_id, player_name, trial_key, score, created_at) "
            "VALUES (?, ?, ?, ?, ?)",
            (session_id, player_name or "Anonim", trial_key, score, int(time.time() * 1000)),
        )
    return get_latest_scores(session_id)


def reset_scores(session_id: str) -> dict:
    with db_cursor() as cur:
        cur.execute("DELETE FROM scores WHERE session_id = ?", (session_id,))
    return dict(EMPTY_SCORES)


def get_leaderboard() -> list:
    with db_cursor() as cur:
        cur.execute(
            """
            SELECT player_name, trial_key, MAX(score) AS best
            FROM scores
            GROUP BY player_name, trial_key
            """
        )
        rows = cur.fetchall()

    players = {}
    for row in rows:
        name = row["player_name"]
        entry = players.setdefault(name, {"playerName": name, **dict(EMPTY_SCORES)})
        entry[row["trial_key"]] = row["best"]

    leaderboard = []
    for entry in players.values():
        total = sum(v for k, v in entry.items() if k in VALID_KEYS and v is not None)
        leaderboard.append({**entry, "total": total})
    leaderboard.sort(key=lambda e: e["total"], reverse=True)
    return leaderboard
