from flask import Blueprint, jsonify, request

from ..auth import admin_required, get_session_id
from ..models import score_model

bp = Blueprint("scores", __name__, url_prefix="/api/scores")


@bp.get("")
def index():
    return jsonify({"success": True, "data": score_model.get_latest_scores(get_session_id())})


@bp.post("")
def store():
    payload = request.get_json(silent=True) or {}
    trial_key = payload.get("trialKey")
    score = payload.get("score")
    player_name = payload.get("playerName")
    try:
        data = score_model.save_score(get_session_id(), player_name, trial_key, int(score))
    except (ValueError, TypeError) as err:
        return jsonify({"success": False, "message": str(err)}), 400
    return jsonify({"success": True, "data": data})


@bp.delete("")
def reset():
    return jsonify({"success": True, "data": score_model.reset_scores(get_session_id())})


@bp.get("/leaderboard")
@admin_required
def leaderboard():
    return jsonify({"success": True, "data": score_model.get_leaderboard()})
