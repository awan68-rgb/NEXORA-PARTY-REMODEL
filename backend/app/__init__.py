"""App factory Flask — wiring semua blueprint (pola MVC: models/ -> routes/)."""
import os
import traceback
from datetime import timedelta

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from .config import CORS_ORIGINS, SECRET_KEY
from .db import init_db
from .routes import auth_routes, game_meta_routes, room_routes, score_routes, settings_routes

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "frontend")


def create_app():
    app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
    app.secret_key = SECRET_KEY
    app.config.update(
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        PERMANENT_SESSION_LIFETIME=timedelta(hours=12),
    )

    CORS(app, supports_credentials=True, origins=CORS_ORIGINS if CORS_ORIGINS != "*" else "*")

    try:
        with app.app_context():
            init_db()
    except Exception as err:  # noqa: BLE001
        print(f"[startup] init_db() gagal: {err}")

    app.register_blueprint(auth_routes.bp)
    app.register_blueprint(settings_routes.bp)
    app.register_blueprint(game_meta_routes.bp)
    app.register_blueprint(score_routes.bp)
    app.register_blueprint(room_routes.bp)

    @app.get("/api/health")
    def health():
        return jsonify({"success": True, "message": "Nexora Party API (Flask) is alive"})

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"success": False, "message": "Route tidak ditemukan"}), 404

    @app.errorhandler(Exception)
    def handle_exception(err):
        if isinstance(err, HTTPException):
            return err
        print(f"[error] {type(err).__name__}: {err}")
        traceback.print_exc()
        return jsonify({"success": False, "message": "Terjadi kesalahan di server"}), 500

    @app.get("/")
    def index():
        return send_from_directory(FRONTEND_DIR, "index.html")

    @app.get("/<path:path>")
    def static_proxy(path):
        full_path = os.path.join(FRONTEND_DIR, path)
        if os.path.isfile(full_path):
            return send_from_directory(FRONTEND_DIR, path)
        return send_from_directory(FRONTEND_DIR, "index.html")

    return app
