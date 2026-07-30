"""Konfigurasi aplikasi Flask — dibaca dari environment variables (.env)."""
import os
from dotenv import load_dotenv

load_dotenv()


def _bool(value, default=True):
    if value is None:
        return default
    return str(value).strip().lower() not in ("false", "0", "no", "")


PORT = int(os.getenv("PORT", "4000"))

# --- Auth ---
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "nexora-admin")
SECRET_KEY = os.getenv("SECRET_KEY", os.getenv("ADMIN_SECRET", "nexora-dev-secret-change-me"))

# --- Database engine: "tidb" (TiDB Cloud / MySQL-compatible) atau "sqlite" (fallback lokal) ---
DB_ENGINE = os.getenv("DB_ENGINE", "sqlite").strip().lower()
DATABASE_PATH = os.getenv("DATABASE_PATH", "./nexora.db")

TIDB_HOST = os.getenv("TIDB_HOST", "")
TIDB_PORT = int(os.getenv("TIDB_PORT", "4000"))
TIDB_USER = os.getenv("TIDB_USER", "")
TIDB_PASSWORD = os.getenv("TIDB_PASSWORD", "")
TIDB_DATABASE = os.getenv("TIDB_DATABASE", "nexora_party")
TIDB_SSL = _bool(os.getenv("TIDB_SSL", "true"))

# --- CORS (kalau frontend & backend beda origin saat development) ---
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")
