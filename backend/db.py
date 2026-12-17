# =============================================================================
# Database: SQLite locally, Postgres in production.
#
# - No DATABASE_URL  -> SQLite file (backend/quizz.db). Python ships with the
#   `sqlite3` module, so no database server is needed. Delete quizz.db to
#   start fresh.
# - DATABASE_URL set -> Postgres (e.g. Neon or Supabase). Needed on Vercel,
#   whose serverless functions can't keep a file between requests.
#
# Either way, the tables are created and seeded (admin user + sample courses)
# the first time the backend starts. The rest of the app writes SQLite-style
# SQL with `?` placeholders; Connection below adapts it for Postgres.
# =============================================================================
import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import g
from werkzeug.security import generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("DATABASE_PATH", BASE_DIR / "quizz.db"))
SEED_FILE = BASE_DIR / "seed_courses.json"

# Vercel's Postgres integrations name the variable DATABASE_URL or POSTGRES_URL.
DATABASE_URL = os.environ.get("DATABASE_URL") or os.environ.get("POSTGRES_URL")
USE_POSTGRES = bool(DATABASE_URL)
ON_VERCEL = bool(os.environ.get("VERCEL"))

if ON_VERCEL and not USE_POSTGRES:
    raise RuntimeError(
        "DATABASE_URL is not set. On Vercel the SQLite file would be wiped between requests, "
        "so connect a Postgres database (e.g. Neon) and set DATABASE_URL."
    )

if USE_POSTGRES:
    import psycopg

    IntegrityError = (sqlite3.IntegrityError, psycopg.IntegrityError)
else:
    IntegrityError = sqlite3.IntegrityError

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,          -- always stored lower-case
    password_hash TEXT NOT NULL,                 -- never the plain password
    role          TEXT NOT NULL CHECK (role IN ('admin', 'student')),
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
    slug        TEXT PRIMARY KEY,                -- URL id, e.g. "javascript"
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    emoji       TEXT NOT NULL DEFAULT '📘',
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    course_slug TEXT NOT NULL REFERENCES courses(slug) ON DELETE CASCADE,
    question    TEXT NOT NULL,
    options     TEXT NOT NULL,                   -- JSON array of strings
    answer      INTEGER NOT NULL,                -- index into options
    explanation TEXT
);

CREATE TABLE IF NOT EXISTS enrollments (
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_slug TEXT NOT NULL REFERENCES courses(slug) ON DELETE CASCADE,
    enrolled_at TEXT NOT NULL,
    PRIMARY KEY (user_id, course_slug)
);

CREATE TABLE IF NOT EXISTS results (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_slug  TEXT NOT NULL REFERENCES courses(slug) ON DELETE CASCADE,
    score        INTEGER NOT NULL,               -- calculated on the server
    total        INTEGER NOT NULL,
    answers      TEXT NOT NULL,                  -- JSON array of picked option indexes
    submitted_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_questions_course ON questions(course_slug);
CREATE INDEX IF NOT EXISTS idx_results_course ON results(course_slug);
CREATE INDEX IF NOT EXISTS idx_results_user ON results(user_id);
"""


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


class Row(dict):
    """A Postgres row that, like sqlite3.Row, works as row["email"] and row[0]."""

    def __getitem__(self, key):
        if isinstance(key, int):
            return list(self.values())[key]
        return super().__getitem__(key)


def _pg_row_factory(cursor):
    names = [col.name for col in cursor.description or []]
    return lambda values: Row(zip(names, values))


class Connection:
    """Wraps a sqlite3 or psycopg connection so the app code works on both.

    - execute() takes `?` placeholders (converted to `%s` for Postgres).
    - `with conn:` commits on success and rolls back on error, like sqlite3.
    """

    def __init__(self, raw, postgres: bool):
        self.raw = raw
        self.postgres = postgres

    def execute(self, sql: str, params=()):
        if self.postgres:
            if not params:
                return self.raw.execute(sql)
            return self.raw.execute(sql.replace("%", "%%").replace("?", "%s"), params)
        return self.raw.execute(sql, params)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, _exc, _tb):
        if exc_type is None:
            self.raw.commit()
        else:
            self.raw.rollback()
        return False

    def close(self) -> None:
        self.raw.close()


def connect() -> Connection:
    if USE_POSTGRES:
        # prepare_threshold=None: no server-side prepared statements, which
        # connection poolers (Neon's "-pooler" URL, PgBouncer) don't all support.
        raw = psycopg.connect(DATABASE_URL, row_factory=_pg_row_factory, prepare_threshold=None)
        return Connection(raw, postgres=True)
    raw = sqlite3.connect(DB_PATH)
    raw.row_factory = sqlite3.Row  # rows behave like dicts: row["email"]
    raw.execute("PRAGMA foreign_keys = ON")
    return Connection(raw, postgres=False)


def get_db() -> Connection:
    """One connection per request, stored on Flask's `g` object."""
    if "db" not in g:
        g.db = connect()
    return g.db


def close_db(_exc=None) -> None:
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db() -> None:
    """Create the tables and, if the database is empty, seed it."""
    if not USE_POSTGRES:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = connect()
    try:
        with conn:
            if USE_POSTGRES:
                # Several serverless instances can cold-start at once; this lock
                # makes them create and seed the tables one at a time.
                conn.execute("SELECT pg_advisory_xact_lock(724001)")
                schema = SCHEMA.replace("INTEGER PRIMARY KEY AUTOINCREMENT", "SERIAL PRIMARY KEY")
                for statement in schema.split(";"):
                    if statement.strip():
                        conn.execute(statement)
            else:
                conn.raw.executescript(SCHEMA)
            if conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
                _seed(conn)
    finally:
        conn.close()


def _seed(conn: Connection) -> None:
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@quizz.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD")
    if not admin_password:
        if ON_VERCEL:
            raise RuntimeError("Set ADMIN_PASSWORD before the first deploy: it becomes the admin's password.")
        admin_password = "admin123"  # local development only
    conn.execute(
        "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)",
        (new_id(), "Administrator", admin_email, generate_password_hash(admin_password), now_iso()),
    )

    courses = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    for course in courses:
        conn.execute(
            "INSERT INTO courses (slug, title, description, emoji, created_at) VALUES (?, ?, ?, ?, ?)",
            (course["slug"], course["title"], course["description"], course["emoji"], now_iso()),
        )
        for q in course["questions"]:
            conn.execute(
                "INSERT INTO questions (course_slug, question, options, answer, explanation) VALUES (?, ?, ?, ?, ?)",
                (course["slug"], q["question"], json.dumps(q["options"]), q["answer"], q.get("explanation")),
            )
    where = "Postgres" if USE_POSTGRES else DB_PATH.name
    print(f"[db] Seeded {where}: admin {admin_email} + {len(courses)} courses")


def question_to_dict(row) -> dict:
    return {
        "id": row["id"],
        "question": row["question"],
        "options": json.loads(row["options"]),
        "answer": row["answer"],
        "explanation": row["explanation"],
    }
