"""Entry point Vercel: expose Flask WSGI app di /api/index.py (root repo)
supaya Vercel otomatis mengenalinya sebagai serverless function Python yang
menangani semua request ke /api/*. App Flask aslinya tetap di backend/app/.
"""
import os
import sys

BACKEND_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend")
sys.path.insert(0, BACKEND_DIR)

from app import create_app  # noqa: E402

app = create_app()
