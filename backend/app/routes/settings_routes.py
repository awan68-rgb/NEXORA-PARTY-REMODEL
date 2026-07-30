from flask import Blueprint, jsonify, request

from ..auth import admin_required
from ..models import settings_model

bp = Blueprint("settings", __name__, url_prefix="/api/settings")


@bp.get("")
def index():
    return jsonify({"success": True, "data": settings_model.get_settings()})


@bp.put("")
@admin_required
def update():
    payload = request.get_json(silent=True) or {}
    return jsonify({"success": True, "data": settings_model.save_settings(payload)})
