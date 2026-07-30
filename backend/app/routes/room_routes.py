from flask import Blueprint, jsonify, request

from ..models import room_model

bp = Blueprint("rooms", __name__, url_prefix="/api/rooms")


@bp.post("")
def create():
    payload = request.get_json(silent=True) or {}
    username = (payload.get("username") or "").strip()
    settings = payload.get("settings") or {}
    if len(username) < 2:
        return jsonify({"success": False, "message": "Nama minimal 2 karakter."}), 400
    return jsonify({"success": True, "data": room_model.create_room(username, settings)})


@bp.post("/join")
def join():
    payload = request.get_json(silent=True) or {}
    pin = payload.get("pin") or ""
    username = (payload.get("username") or "").strip()
    room = room_model.join_room(pin, username)
    if room is None:
        return jsonify({"success": False, "message": "Room dengan PIN tersebut tidak ditemukan."}), 404
    return jsonify({"success": True, "data": room})


@bp.get("/<pin>")
def show(pin):
    room = room_model.get_room(pin)
    if room is None:
        return jsonify({"success": False, "message": "Room tidak ditemukan."}), 404
    return jsonify({"success": True, "data": room})
