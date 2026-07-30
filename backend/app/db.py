"""Koneksi & inisialisasi database.

Engine dipilih lewat DB_ENGINE di .env:
  - "tidb"   — TiDB Cloud (MySQL-compatible, wajib SSL). Dipakai saat deploy (Vercel).
  - "sqlite" — file lokal, tanpa setup apa pun. Dipakai default untuk development lokal.

Model (`app/models/*.py`) selalu ditulis pakai placeholder gaya SQLite ("?")
supaya kodenya tidak perlu tahu engine apa yang sedang dipakai — QueryCursor
di bawah ini otomatis translate "?" jadi "%s" kalau lagi pakai TiDB/MySQL.
"""
import re
import sqlite3
from contextlib import contextmanager

from .config import (
    DATABASE_PATH,
    DB_ENGINE,
    TIDB_DATABASE,
    TIDB_HOST,
    TIDB_PASSWORD,
    TIDB_PORT,
    TIDB_SSL,
    TIDB_USER,
)

_SQLITE_STATEMENTS = [
    """CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        settings_json TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS game_meta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        meta_json TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        player_name TEXT NOT NULL,
        trial_key TEXT NOT NULL,
        score INTEGER NOT NULL,
        created_at INTEGER NOT NULL
    )""",
    "CREATE INDEX IF NOT EXISTS idx_scores_session ON scores (session_id)",
    "CREATE INDEX IF NOT EXISTS idx_scores_trial ON scores (trial_key)",
    """CREATE TABLE IF NOT EXISTS rooms (
        pin TEXT PRIMARY KEY,
        host TEXT NOT NULL,
        settings_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS room_players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pin TEXT NOT NULL,
        username TEXT NOT NULL,
        joined_at INTEGER NOT NULL
    )""",
    "CREATE INDEX IF NOT EXISTS idx_room_players_pin ON room_players (pin)",
]

_TIDB_STATEMENTS = [
    """CREATE TABLE IF NOT EXISTS settings (
        id INT PRIMARY KEY,
        settings_json LONGTEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS game_meta (
        id INT PRIMARY KEY,
        meta_json LONGTEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS scores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(191) NOT NULL,
        player_name VARCHAR(191) NOT NULL,
        trial_key VARCHAR(32) NOT NULL,
        score INT NOT NULL,
        created_at BIGINT NOT NULL,
        INDEX idx_scores_session (session_id),
        INDEX idx_scores_trial (trial_key)
    )""",
    """CREATE TABLE IF NOT EXISTS rooms (
        pin VARCHAR(6) PRIMARY KEY,
        host VARCHAR(191) NOT NULL,
        settings_json LONGTEXT NOT NULL,
        created_at BIGINT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS room_players (
        id INT AUTO_INCREMENT PRIMARY KEY,
        pin VARCHAR(6) NOT NULL,
        username VARCHAR(191) NOT NULL,
        joined_at BIGINT NOT NULL,
        INDEX idx_room_players_pin (pin)
    )""",
]

_PLACEHOLDER_RE = re.compile(r"\?")


class QueryCursor:
    """Bungkus cursor asli supaya model selalu bisa pakai placeholder '?',
    baik lagi konek ke SQLite maupun TiDB/MySQL (yang butuh '%s')."""

    def __init__(self, raw_cursor, translate: bool):
        self._cur = raw_cursor
        self._translate = translate

    def execute(self, sql, params=()):
        if self._translate:
            sql = _PLACEHOLDER_RE.sub("%s", sql)
        return self._cur.execute(sql, params)

    def __getattr__(self, name):
        return getattr(self._cur, name)


def get_connection():
    if DB_ENGINE == "tidb":
        import pymysql
        import pymysql.cursors

        ssl_context = None
        if TIDB_SSL:
            import ssl as ssl_lib
            ssl_context = ssl_lib.create_default_context()

        return pymysql.connect(
            host=TIDB_HOST,
            port=TIDB_PORT,
            user=TIDB_USER,
            password=TIDB_PASSWORD,
            database=TIDB_DATABASE,
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=False,
            ssl=ssl_context,
        )

    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    """Bikin semua tabel kalau belum ada. Dipanggil sekali saat startup.

    Tiap statement dieksekusi mandiri: kalau satu gagal (mis. index sudah ada,
    atau satu fitur SQL tidak didukung), statement LAIN tetap lanjut dibuat —
    supaya satu masalah kecil tidak bikin semua tabel gagal terbentuk.
    """
    conn = get_connection()
    try:
        statements = _TIDB_STATEMENTS if DB_ENGINE == "tidb" else _SQLITE_STATEMENTS
        cur = conn.cursor()
        for statement in statements:
            try:
                cur.execute(statement)
                conn.commit()
            except Exception as err:  # noqa: BLE001
                conn.rollback()
                msg = str(err).lower()
                if "already exists" not in msg and "duplicate" not in msg:
                    print(f"[init_db] gagal jalankan statement, dilewati: {err}")
    finally:
        conn.close()


@contextmanager
def db_cursor():
    """Context manager: buka koneksi, kasih cursor ber-placeholder '?', commit, lalu tutup."""
    conn = get_connection()
    try:
        translate = DB_ENGINE == "tidb"
        cur = QueryCursor(conn.cursor(), translate)
        yield cur
        conn.commit()
    finally:
        conn.close()


def upsert_json_singleton(table: str, json_column: str, row_id: int, json_text: str) -> None:
    """Insert-or-update satu baris JSON (dipakai settings & game_meta, id selalu 1)."""
    with db_cursor() as cur:
        if DB_ENGINE == "tidb":
            cur.execute(
                f"INSERT INTO {table} (id, {json_column}) VALUES (?, ?) "
                f"ON DUPLICATE KEY UPDATE {json_column} = VALUES({json_column})",
                (row_id, json_text),
            )
        else:
            cur.execute(
                f"INSERT INTO {table} (id, {json_column}) VALUES (?, ?) "
                f"ON CONFLICT(id) DO UPDATE SET {json_column} = excluded.{json_column}",
                (row_id, json_text),
            )