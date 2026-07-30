import json
import random
import re
import time

from ..db import db_cursor


def _normalize_pin(pin: str) -> str:
    return re.sub(r"\D", "", str(pin or ""))[:6]


def _pin_exists(cur, pin: str) -> bool:
    cur.execute("SELECT pin FROM rooms WHERE pin = ?", (pin,))
    return cur.fetchone() is not None


def create_room(username: str, settings: dict) -> dict:
    with db_cursor() as cur:
        pin = str(random.randint(100000, 999999))
        while _pin_exists(cur, pin):
            pin = str(random.randint(100000, 999999))
        created_at = int(time.time() * 1000)
        cur.execute(
            "INSERT INTO rooms (pin, host, settings_json, created_at) VALUES (?, ?, ?, ?)",
            (pin, username, json.dumps(settings), created_at),
        )
        cur.execute(
            "INSERT INTO room_players (pin, username, joined_at) VALUES (?, ?, ?)",
            (pin, username, created_at),
        )
    return get_room(pin)


def join_room(pin: str, username: str):
    room_pin = _normalize_pin(pin)
    room = get_room(room_pin)
    if room is None:
        return None
    already_joined = any(p["username"].lower() == username.lower() for p in room["players"])
    if not already_joined:
        with db_cursor() as cur:
            cur.execute(
                "INSERT INTO room_players (pin, username, joined_at) VALUES (?, ?, ?)",
                (room_pin, username, int(time.time() * 1000)),
            )
    return get_room(room_pin)


def get_room(pin: str):
    room_pin = _normalize_pin(pin)
    with db_cursor() as cur:
        cur.execute("SELECT * FROM rooms WHERE pin = ?", (room_pin,))
        room_row = cur.fetchone()
        if room_row is None:
            return None
        cur.execute(
            "SELECT username, joined_at FROM room_players WHERE pin = ? ORDER BY joined_at ASC",
            (room_pin,),
        )
        player_rows = cur.fetchall()

    return {
        "pin": room_row["pin"],
        "host": room_row["host"],
        "settings": json.loads(room_row["settings_json"]),
        "createdAt": room_row["created_at"],
        "players": [{"username": p["username"], "joinedAt": p["joined_at"]} for p in player_rows],
    }
