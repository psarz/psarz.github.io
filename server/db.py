"""SQLite storage for the Race Day Phase 2 server.

Zero-dependency: Python stdlib sqlite3 only. One file database,
WAL mode so reads never block writes. All queries are parameterised.
"""

import json
import os
import sqlite3
import threading
import time

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS profiles (
    user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data       TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS laps (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    username  TEXT NOT NULL,
    bike      TEXT NOT NULL,
    time_ms   INTEGER NOT NULL,
    position  INTEGER NOT NULL,
    raced_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_laps_time ON laps(time_ms);
CREATE INDEX IF NOT EXISTS idx_laps_user_time ON laps(user_id, time_ms);
"""


class Database:
    def __init__(self, path):
        self.path = path
        directory = os.path.dirname(os.path.abspath(path))
        os.makedirs(directory, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute("PRAGMA foreign_keys=ON")
        self._conn.executescript(SCHEMA)
        self._conn.commit()

    def close(self):
        with self._lock:
            self._conn.close()

    # -- users ---------------------------------------------------------

    def create_user(self, username, password_hash):
        """Returns the new user id, or None if the name is taken."""
        with self._lock:
            try:
                cur = self._conn.execute(
                    "INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)",
                    (username, password_hash, int(time.time())),
                )
                self._conn.commit()
                return cur.lastrowid
            except sqlite3.IntegrityError:
                return None

    def get_user_by_name(self, username):
        with self._lock:
            row = self._conn.execute(
                "SELECT id, username, password_hash FROM users WHERE username = ?",
                (username,),
            ).fetchone()
            return dict(row) if row else None

    def get_user_by_id(self, user_id):
        with self._lock:
            row = self._conn.execute(
                "SELECT id, username FROM users WHERE id = ?", (user_id,)
            ).fetchone()
            return dict(row) if row else None

    # -- sessions ------------------------------------------------------

    def create_session(self, token, user_id, expires_at):
        with self._lock:
            self._conn.execute(
                "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                (token, user_id, int(time.time()), expires_at),
            )
            self._conn.commit()

    def get_session_user(self, token):
        """Returns the user dict for a live token, else None."""
        with self._lock:
            row = self._conn.execute(
                "SELECT user_id, expires_at FROM sessions WHERE token = ?", (token,)
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= int(time.time()):
                self._conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                self._conn.commit()
                return None
            user = self._conn.execute(
                "SELECT id, username FROM users WHERE id = ?", (row["user_id"],)
            ).fetchone()
            return dict(user) if user else None

    def delete_session(self, token):
        with self._lock:
            self._conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            self._conn.commit()

    # -- profiles ------------------------------------------------------

    def get_profile(self, user_id):
        with self._lock:
            row = self._conn.execute(
                "SELECT data, updated_at FROM profiles WHERE user_id = ?", (user_id,)
            ).fetchone()
            if not row:
                return None
            return {"data": json.loads(row["data"]), "updated_at": row["updated_at"]}

    def put_profile(self, user_id, data):
        with self._lock:
            self._conn.execute(
                "INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?) "
                "ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
                (user_id, json.dumps(data), int(time.time())),
            )
            self._conn.commit()

    # -- laps ----------------------------------------------------------

    def add_lap(self, user_id, username, bike, time_ms, position):
        with self._lock:
            cur = self._conn.execute(
                "INSERT INTO laps (user_id, username, bike, time_ms, position, raced_at) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (user_id, username, bike, time_ms, position, int(time.time())),
            )
            self._conn.commit()
            return cur.lastrowid

    def top_laps(self, limit=20):
        """Fastest lap per rider, fastest first."""
        with self._lock:
            rows = self._conn.execute(
                "SELECT l.username, l.bike, l.time_ms, l.position, l.raced_at "
                "FROM laps l JOIN (SELECT user_id, MIN(time_ms) AS best FROM laps GROUP BY user_id) b "
                "ON l.user_id = b.user_id AND l.time_ms = b.best "
                "ORDER BY l.time_ms ASC LIMIT ?",
                (limit,),
            ).fetchall()
            return [dict(r) for r in rows]

    def user_best_laps(self, user_id, limit=5):
        with self._lock:
            rows = self._conn.execute(
                "SELECT bike, time_ms, position, raced_at FROM laps "
                "WHERE user_id = ? ORDER BY time_ms ASC LIMIT ?",
                (user_id, limit),
            ).fetchall()
            return [dict(r) for r in rows]

    def count_laps(self):
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) AS n FROM laps").fetchone()
            return row["n"]
