from flask import Blueprint, jsonify, request

from ..auth import admin_required
from ..models import game_meta_model

bp = Blueprint("game_meta", __name__, url_prefix="/api/game-meta")


@bp.get("")
def index():
    return jsonify({"success": True, "data": game_meta_model.get_game_meta()})


@bp.put("")
@admin_required
def update():
    payload = request.get_json(silent=True) or {}
    return jsonify({"success": True, "data": game_meta_model.save_game_meta(payload)})
