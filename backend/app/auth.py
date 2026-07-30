"""Auth berbasis session cookie Flask (signed, httpOnly) — mendukung logout
sungguhan per role (session dihapus di server, bukan cuma dibuang di frontend)."""
from functools import wraps

from flask import jsonify, session


def current_user():
    if not session.get("role"):
        return None
    return {"role": session["role"], "username": session.get("username")}


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("role"):
            return jsonify({"success": False, "message": "Silakan login terlebih dahulu."}), 401
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("role") != "admin":
            return jsonify({"success": False, "message": "Akses admin diperlukan."}), 401
        return fn(*args, **kwargs)

    return wrapper


def get_session_id():
    # Dipakai untuk mengelompokkan skor sesi pemain yang belum tentu admin.
    sid = session.get("session_id")
    return sid or "default"
