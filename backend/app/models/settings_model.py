"""Model settings — satu baris global (id=1), berlaku untuk semua pemain."""
import json

from ..db import db_cursor, upsert_json_singleton

DEFAULT_SETTINGS = {
    "numeric": {"difficulty": "sedang", "rounds": 6, "time": 45, "revealAnswer": True, "questions": []},
    "logic": {
        "difficulty": "sedang",
        "suspectCount": 60,
        "time": 240,
        "story": "Sebuah artefak berharga raib dari ruang arsip. Telusuri data tersangka dan cocokkan setiap petunjuk deduksi untuk mengungkap pelakunya.",
        "suspects": [],
        "deductions": [],
    },
    # answerTime = detik untuk menjawab tiap soal recall (0 = tanpa batas waktu)
    "memory": {"difficulty": "sedang", "memorizeTime": 300, "questionCount": 20, "answerTime": 20, "codeLines": [], "questions": []},
    "spatial": {"difficulty": "sedang", "rounds": 8, "time": 15, "questions": []},
}


def get_settings() -> dict:
    with db_cursor() as cur:
        cur.execute("SELECT settings_json FROM settings WHERE id = 1")
        row = cur.fetchone()
        if row is None:
            cur.execute(
                "INSERT INTO settings (id, settings_json) VALUES (1, ?)",
                (json.dumps(DEFAULT_SETTINGS),),
            )
            return json.loads(json.dumps(DEFAULT_SETTINGS))
    return json.loads(row["settings_json"])


def save_settings(new_settings: dict) -> dict:
    upsert_json_singleton("settings", "settings_json", 1, json.dumps(new_settings))
    return new_settings
