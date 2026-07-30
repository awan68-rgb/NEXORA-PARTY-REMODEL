import uuid

from flask import Blueprint, jsonify, request, session

from ..auth import current_user
from ..config import ADMIN_PASSWORD, ADMIN_USERNAME

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.post("/login")
def login():
    payload = request.get_json(silent=True) or {}
    role = payload.get("role")
    username = (payload.get("username") or "").strip()
    password = payload.get("password") or ""

    if role == "admin":
        if username != ADMIN_USERNAME or password != ADMIN_PASSWORD:
            return jsonify({"success": False, "message": "Username atau password admin salah."}), 401
        session["role"] = "admin"
        session["username"] = ADMIN_USERNAME
        session.permanent = True
        return jsonify({"success": True, "data": {"role": "admin", "username": ADMIN_USERNAME}})

    if role == "player" and len(username) >= 2:
        session["role"] = "player"
        session["username"] = username
        session["session_id"] = session.get("session_id") or f"sess-{uuid.uuid4().hex[:12]}"
        session.permanent = True
        return jsonify({"success": True, "data": {"role": "player", "username": username}})

    return jsonify({"success": False, "message": "Username player minimal 2 karakter."}), 400


@bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"success": True, "data": {"loggedOut": True}})


@bp.get("/me")
def me():
    user = current_user()
    return jsonify({"success": True, "data": user})
