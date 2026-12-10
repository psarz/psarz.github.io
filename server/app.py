#!/usr/bin/env python3
"""Race Day Phase 2 server — self-hosted, zero dependencies.

Serves the static game from the repo root and exposes a small JSON API:

    POST /api/register        {username, password} -> {token, username}
    POST /api/login           {username, password} -> {token, username}
    POST /api/logout          (Bearer token)       -> {ok}
    GET  /api/me              (Bearer token)       -> {username, profile}
    PUT  /api/profile         (Bearer token) {profile} -> {ok, updated_at}
    POST /api/laps            (Bearer token) {bike, timeMs, position} -> {ok, rank}
    GET  /api/leaderboard     -> {entries: [{username, bike, timeMs, position, racedAt}]}
    GET  /api/health          -> {ok, laps, users}

Run:  python3 server/app.py [--port 8787] [--host 127.0.0.1]
Env:  RACE_DAY_DB (path, default server/data/race-day.db)
      RACE_DAY_STATIC_ROOT (default: repo root, parent of server/)
"""

import argparse
import json
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auth  # noqa: E402
from db import Database  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(HERE)
STATIC_ROOT = os.environ.get("RACE_DAY_STATIC_ROOT", REPO_ROOT)
DB_PATH = os.environ.get(
    "RACE_DAY_DB", os.path.join(HERE, "data", "race-day.db")
)

BIKE_IDS = {"streetfighter", "circuit-racer", "adventure-tourer"}
USERNAME_RE = re.compile(r"^[A-Za-z0-9_.\- ]{3,24}$")
MIN_PASSWORD_LEN = 6
MAX_PASSWORD_LEN = 128
MIN_LAP_MS = 40_000          # plausibility floor (matches client)
MAX_LAP_MS = 10 * 60 * 1000  # 10 minutes
MAX_BODY_BYTES = 256 * 1024
RATE_LIMIT = 30              # requests per minute per IP (all /api)
RATE_WINDOW = 60.0

db = Database(DB_PATH)

# ---------------------------------------------------------------------------
# Rate limiting (simple in-memory token bucket per IP)
# ---------------------------------------------------------------------------

_rate_lock = threading.Lock()
_rate_hits = {}


def rate_limited(ip):
    now = time.time()
    with _rate_lock:
        hits = [t for t in _rate_hits.get(ip, []) if now - t < RATE_WINDOW]
        hits.append(now)
        _rate_hits[ip] = hits
        return len(hits) > RATE_LIMIT


# ---------------------------------------------------------------------------
# Validation helpers
# ---------------------------------------------------------------------------


def valid_username(name):
    return isinstance(name, str) and bool(USERNAME_RE.match(name.strip()))


def valid_password(pw):
    return isinstance(pw, str) and MIN_PASSWORD_LEN <= len(pw) <= MAX_PASSWORD_LEN


def sanitize_profile(raw):
    """Accept the client's profile JSON but bound its size/shape.

    The client already sanitizes; the server re-checks the essentials so a
    hostile client cannot store arbitrary junk or huge blobs.
    """
    if not isinstance(raw, dict):
        return None
    text = json.dumps(raw)
    if len(text) > 64 * 1024:
        return None
    return raw


# ---------------------------------------------------------------------------
# HTTP handler
# ---------------------------------------------------------------------------

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".wasm": "application/wasm",
    ".webm": "video/webm",
    ".md": "text/markdown; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
}

# Never serve these paths statically.
BLOCKED_PREFIXES = ("/server/", "/.git/")


class Handler(BaseHTTPRequestHandler):
    server_version = "RaceDay/2.0"
    protocol_version = "HTTP/1.1"

    # -- plumbing ------------------------------------------------------

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def _send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def _send_error_json(self, status, message):
        self._send_json(status, {"error": message})

    def _read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY_BYTES:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None

    def _bearer_token(self):
        header = self.headers.get("Authorization") or ""
        if header.startswith("Bearer "):
            return header[len("Bearer "):].strip()
        return None

    def _current_user(self):
        token = self._bearer_token()
        if not token:
            return None
        return db.get_session_user(auth.hash_token(token))

    def _client_ip(self):
        # Behind cloudflared the real client IP arrives in CF-Connecting-IP.
        return (
            self.headers.get("CF-Connecting-IP")
            or self.headers.get("X-Forwarded-For", "").split(",")[0].strip()
            or self.client_address[0]
        )

    # -- verbs ---------------------------------------------------------

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path.startswith("/api/"):
            if rate_limited(self._client_ip()):
                return self._send_error_json(429, "Too many requests — slow down.")
            return self._handle_api_get(path)
        return self._serve_static(path)

    def do_POST(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/"):
            return self._send_error_json(404, "Not found.")
        if rate_limited(self._client_ip()):
            return self._send_error_json(429, "Too many requests — slow down.")
        return self._handle_api_post(path)

    def do_PUT(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/"):
            return self._send_error_json(404, "Not found.")
        if rate_limited(self._client_ip()):
            return self._send_error_json(429, "Too many requests — slow down.")
        return self._handle_api_put(path)

    # -- API -----------------------------------------------------------

    def _handle_api_get(self, path):
        if path == "/api/health":
            return self._send_json(200, {"ok": True, "laps": db.count_laps()})
        if path == "/api/leaderboard":
            entries = [
                {
                    "username": row["username"],
                    "bike": row["bike"],
                    "timeMs": row["time_ms"],
                    "position": row["position"],
                    "racedAt": row["raced_at"],
                }
                for row in db.top_laps(limit=20)
            ]
            return self._send_json(200, {"entries": entries})
        if path == "/api/me":
            user = self._current_user()
            if not user:
                return self._send_error_json(401, "Not signed in.")
            stored = db.get_profile(user["id"])
            return self._send_json(200, {
                "username": user["username"],
                "profile": stored["data"] if stored else None,
                "updated_at": stored["updated_at"] if stored else None,
            })
        return self._send_error_json(404, "Not found.")

    def _handle_api_post(self, path):
        if path == "/api/register":
            return self._register()
        if path == "/api/login":
            return self._login()
        if path == "/api/logout":
            token = self._bearer_token()
            if token:
                db.delete_session(auth.hash_token(token))
            return self._send_json(200, {"ok": True})
        if path == "/api/laps":
            return self._submit_lap()
        return self._send_error_json(404, "Not found.")

    def _handle_api_put(self, path):
        if path == "/api/profile":
            user = self._current_user()
            if not user:
                return self._send_error_json(401, "Not signed in.")
            body = self._read_json()
            profile = sanitize_profile(body.get("profile") if body else None)
            if profile is None:
                return self._send_error_json(400, "Invalid profile.")
            db.put_profile(user["id"], profile)
            return self._send_json(200, {"ok": True})
        return self._send_error_json(404, "Not found.")

    def _register(self):
        body = self._read_json() or {}
        username = (body.get("username") or "").strip()
        password = body.get("password") or ""
        if not valid_username(username):
            return self._send_error_json(
                400, "Username must be 3–24 letters, numbers, spaces, . _ or -."
            )
        if not valid_password(password):
            return self._send_error_json(
                400, "Password must be at least 6 characters."
            )
        user_id = db.create_user(username, auth.hash_password(password))
        if user_id is None:
            return self._send_error_json(409, "That username is already taken.")
        raw_token, stored_token = auth.new_token()
        db.create_session(
            stored_token, user_id, int(time.time()) + auth.SESSION_TTL_SECONDS
        )
        return self._send_json(201, {"token": raw_token, "username": username})

    def _login(self):
        body = self._read_json() or {}
        username = (body.get("username") or "").strip()
        password = body.get("password") or ""
        user = db.get_user_by_name(username) if username else None
        # Verify against a dummy hash when the user does not exist so the
        # response time does not reveal which usernames are registered.
        stored = user["password_hash"] if user else _DUMMY_HASH
        ok = auth.verify_password(password, stored) and user is not None
        if not ok:
            return self._send_error_json(401, "Invalid username or password.")
        raw_token, stored_token = auth.new_token()
        db.create_session(
            stored_token, user["id"], int(time.time()) + auth.SESSION_TTL_SECONDS
        )
        return self._send_json(200, {"token": raw_token, "username": user["username"]})

    def _submit_lap(self):
        user = self._current_user()
        if not user:
            return self._send_error_json(401, "Not signed in.")
        body = self._read_json() or {}
        bike = body.get("bike")
        time_ms = body.get("timeMs")
        position = body.get("position")
        if bike not in BIKE_IDS:
            return self._send_error_json(400, "Unknown bike.")
        if not isinstance(time_ms, (int, float)) or not (
            MIN_LAP_MS <= time_ms <= MAX_LAP_MS
        ):
            return self._send_error_json(400, "Invalid lap time.")
        if not isinstance(position, int) or not (1 <= position <= 6):
            position = 6
        db.add_lap(user["id"], user["username"], bike, int(time_ms), position)
        rank = None
        for index, row in enumerate(db.top_laps(limit=100)):
            if row["username"] == user["username"]:
                rank = index + 1
                break
        return self._send_json(201, {"ok": True, "rank": rank})

    # -- static files --------------------------------------------------

    def _serve_static(self, path):
        if any(path.startswith(prefix) for prefix in BLOCKED_PREFIXES):
            return self._send_error_json(404, "Not found.")
        rel = path.lstrip("/")
        if rel in ("", "/"):
            rel = "index.html"
        # Normalise and confine to STATIC_ROOT.
        full = os.path.normpath(os.path.join(STATIC_ROOT, rel))
        if not (full == STATIC_ROOT or full.startswith(STATIC_ROOT + os.sep)):
            return self._send_error_json(404, "Not found.")
        if os.path.isdir(full):
            full = os.path.join(full, "index.html")
        if not os.path.isfile(full):
            return self._send_error_json(404, "Not found.")
        ext = os.path.splitext(full)[1].lower()
        content_type = MIME_TYPES.get(ext, "application/octet-stream")
        size = os.path.getsize(full)
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(size))
        # Game assets change often during development; keep caches honest.
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        with open(full, "rb") as fh:
            while True:
                chunk = fh.read(64 * 1024)
                if not chunk:
                    break
                self.wfile.write(chunk)


_DUMMY_HASH = auth.hash_password("not-a-real-password")


def main():
    parser = argparse.ArgumentParser(description="Race Day Phase 2 server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(
        "Race Day server on http://{}:{} (static root: {})".format(
            args.host, args.port, STATIC_ROOT
        ),
        flush=True,
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        db.close()


if __name__ == "__main__":
    main()
