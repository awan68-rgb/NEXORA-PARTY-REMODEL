"""Model game_meta — judul & deskripsi tiap trial, bisa diedit admin."""
import json

from ..db import db_cursor, upsert_json_singleton

DEFAULT_META = {
    "numeric": {"title": "Flowforge", "desc": "Baca alur algoritma, ikuti operasi, lalu temukan nilai Output."},
    "logic": {"title": "Data Noir", "desc": "Saring database tersangka dan pecahkan kasus lewat deduksi."},
    "memory": {"title": "Code Vault", "desc": "Simpan source code dalam ingatan, lalu buktikan lewat recall dan trace."},
    "spatial": {"title": "Nodecraft", "desc": "Baca susunan kubus dan pecahkan koneksi topologi melalui penalaran spatial."},
}


def get_game_meta() -> dict:
    with db_cursor() as cur:
        cur.execute("SELECT meta_json FROM game_meta WHERE id = 1")
        row = cur.fetchone()
        if row is None:
            cur.execute(
                "INSERT INTO game_meta (id, meta_json) VALUES (1, ?)",
                (json.dumps(DEFAULT_META),),
            )
            return json.loads(json.dumps(DEFAULT_META))
    return json.loads(row["meta_json"])


def save_game_meta(new_meta: dict) -> dict:
    merged = get_game_meta()
    for key, value in new_meta.items():
        if key in merged:
            merged[key] = {**merged[key], **value}
    upsert_json_singleton("game_meta", "meta_json", 1, json.dumps(merged))
    return merged
