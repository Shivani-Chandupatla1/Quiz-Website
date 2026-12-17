# =============================================================================
# Quizz backend — a JSON API built with Flask + SQLite.
#
# Every URL starts with /api. The React frontend (../frontend) calls these with
# fetch(). During development Vite proxies /api to this server, so the browser
# sees one origin and the session cookie just works.
#
# Auth: on login we store the user's id in Flask's `session`, which is a cookie
# signed with SECRET_KEY (httpOnly, so browser JS can't read it, and tamper-proof).
# Every protected route re-loads the user from the database.
#
# Run:  python app.py   (http://localhost:5000)
# On Vercel, api/index.py imports `app` from this file (see vercel.json).
# =============================================================================
import json
import os
import re
from datetime import timedelta
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

load_dotenv()  # read backend/.env if present

import db  # noqa: E402  (db reads ADMIN_* env vars, so load .env first)
from db import get_db, new_id, now_iso, question_to_dict  # noqa: E402

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

SECRET_KEY = os.environ.get("SECRET_KEY")
if not SECRET_KEY:
    if db.ON_VERCEL:
        # With a known key, anyone could forge a session cookie and log in as admin.
        raise RuntimeError("Set the SECRET_KEY environment variable in Vercel before deploying.")
    SECRET_KEY = "dev-only-insecure-secret-change-me"

app = Flask(__name__, static_folder=None)
app.config.update(
    SECRET_KEY=SECRET_KEY,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    # Vercel always serves over HTTPS, so only send the cookie securely there.
    SESSION_COOKIE_SECURE=db.ON_VERCEL or os.environ.get("SESSION_COOKIE_SECURE") == "1",
    PERMANENT_SESSION_LIFETIME=timedelta(days=7),
    JSON_AS_ASCII=False,
)
app.teardown_appcontext(db.close_db)
db.init_db()

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
def error(message: str, status: int = 400):
    return jsonify({"error": message}), status


def body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def text(data: dict, key: str) -> str:
    value = data.get(key)
    return value.strip() if isinstance(value, str) else ""


def public_user(row) -> dict:
    """User fields that are safe to send to the browser (no password hash)."""
    return {"id": row["id"], "name": row["name"], "email": row["email"], "role": row["role"], "createdAt": row["created_at"]}


def current_user():
    """The logged-in user row, or None. Cached for the rest of the request."""
    if "user" not in g:
        user_id = session.get("user_id")
        g.user = (
            get_db().execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone() if user_id else None
        )
    return g.user


def require_role(role: str):
    """Decorator: 401 if logged out, 403 if the user has the wrong role."""

    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            user = current_user()
            if user is None:
                return error("Please log in.", 401)
            if user["role"] != role:
                return error("You don't have access to this.", 403)
            return view(user, *args, **kwargs)

        return wrapper

    return decorator


def pct(score: int, total: int) -> int:
    return round(score / total * 100) if total else 0


def slugify(value: str) -> str:
    """'Intro to Python!' -> 'intro-to-python'"""
    return re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")


def course_dict(row, question_count=None) -> dict:
    data = {"slug": row["slug"], "title": row["title"], "description": row["description"], "emoji": row["emoji"]}
    if question_count is not None:
        data["questionCount"] = question_count
    return data


def courses_with_counts():
    return get_db().execute(
        """SELECT c.*, COUNT(q.id) AS question_count
           FROM courses c LEFT JOIN questions q ON q.course_slug = c.slug
           GROUP BY c.slug ORDER BY c.created_at, c.slug"""
    ).fetchall()


def is_enrolled(user_id: str, slug: str) -> bool:
    return (
        get_db()
        .execute("SELECT 1 FROM enrollments WHERE user_id = ? AND course_slug = ?", (user_id, slug))
        .fetchone()
        is not None
    )


@app.before_request
def require_json_for_writes():
    # Browsers can't send a cross-site JSON POST without CORS permission (which
    # we never grant), so insisting on JSON doubles as CSRF protection.
    if request.path.startswith("/api/") and request.method == "POST" and not request.is_json:
        return error("Expected a JSON request body.", 415)


# -----------------------------------------------------------------------------
# Auth
# -----------------------------------------------------------------------------
def log_in(user_row):
    session.clear()
    session.permanent = True
    session["user_id"] = user_row["id"]


@app.get("/api/auth/me")
def me():
    user = current_user()
    return jsonify({"user": public_user(user) if user else None})


@app.post("/api/auth/signup")
def signup():
    """Create a STUDENT account. Signup can never create an admin."""
    data = body()
    name = text(data, "name")
    email = text(data, "email").lower()
    password = data.get("password") or ""
    confirm = data.get("confirm") or ""

    if len(name) < 2:
        return error("Please enter your name.")
    if not EMAIL_RE.match(email):
        return error("Please enter a valid email address.")
    if len(password) < 6:
        return error("Password must be at least 6 characters.")
    if password != confirm:
        return error("Passwords do not match.")

    conn = get_db()
    user_id = new_id()
    try:
        with conn:
            conn.execute(
                "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'student', ?)",
                (user_id, name, email, generate_password_hash(password), now_iso()),
            )
    except db.IntegrityError:  # UNIQUE(email) failed
        return error("An account with this email already exists.", 409)

    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    log_in(user)
    return jsonify({"user": public_user(user)}), 201


@app.post("/api/auth/login")
def login():
    data = body()
    email = text(data, "email").lower()
    password = data.get("password") or ""
    if not email or not password:
        return error("Please enter your email and password.")

    user = get_db().execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    # Same message for "no such user" and "wrong password" so attackers can't
    # discover which emails are registered.
    if user is None or not check_password_hash(user["password_hash"], password):
        return error("Invalid email or password.", 401)

    log_in(user)
    return jsonify({"user": public_user(user)})


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


# -----------------------------------------------------------------------------
# Public
# -----------------------------------------------------------------------------
@app.get("/api/stats")
def stats():
    conn = get_db()
    return jsonify(
        {
            "courses": conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0],
            "questions": conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0],
        }
    )


# -----------------------------------------------------------------------------
# Student
# -----------------------------------------------------------------------------
@app.get("/api/student/dashboard")
@require_role("student")
def student_dashboard(user):
    conn = get_db()
    enrolled = {
        r["course_slug"]
        for r in conn.execute("SELECT course_slug FROM enrollments WHERE user_id = ?", (user["id"],))
    }
    results = conn.execute(
        """SELECT r.*, c.title AS course_title FROM results r
           JOIN courses c ON c.slug = r.course_slug
           WHERE r.user_id = ? ORDER BY r.submitted_at DESC""",
        (user["id"],),
    ).fetchall()

    my_courses, available = [], []
    for c in courses_with_counts():
        course = course_dict(c, c["question_count"])
        if c["slug"] in enrolled:
            attempts = [r for r in results if r["course_slug"] == c["slug"]]
            course["attempts"] = len(attempts)
            course["best"] = max((pct(r["score"], r["total"]) for r in attempts), default=None)
            my_courses.append(course)
        else:
            available.append(course)

    return jsonify(
        {
            "user": public_user(user),
            "enrolled": my_courses,
            "available": available,
            "results": [
                {
                    "id": r["id"],
                    "courseTitle": r["course_title"],
                    "score": r["score"],
                    "total": r["total"],
                    "submittedAt": r["submitted_at"],
                }
                for r in results[:10]
            ],
        }
    )


@app.post("/api/student/enroll")
@require_role("student")
def enroll(user):
    slug = text(body(), "course")
    conn = get_db()
    if conn.execute("SELECT 1 FROM courses WHERE slug = ?", (slug,)).fetchone() is None:
        return error("Course not found.", 404)
    with conn:
        conn.execute(
            "INSERT INTO enrollments (user_id, course_slug, enrolled_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
            (user["id"], slug, now_iso()),
        )
    return jsonify({"ok": True})


@app.post("/api/student/unenroll")
@require_role("student")
def unenroll(user):
    """Leave a course. Past results are kept."""
    slug = text(body(), "course")
    conn = get_db()
    with conn:
        conn.execute("DELETE FROM enrollments WHERE user_id = ? AND course_slug = ?", (user["id"], slug))
    return jsonify({"ok": True})


@app.get("/api/quiz/<slug>")
@require_role("student")
def get_quiz(user, slug):
    conn = get_db()
    course = conn.execute("SELECT * FROM courses WHERE slug = ?", (slug,)).fetchone()
    if course is None:
        return error("Course not found.", 404)
    if not is_enrolled(user["id"], slug):
        return error("You are not enrolled in this course.", 403)
    questions = conn.execute("SELECT * FROM questions WHERE course_slug = ? ORDER BY id", (slug,)).fetchall()
    return jsonify({"course": course_dict(course), "questions": [question_to_dict(q) for q in questions]})


@app.post("/api/quiz/<slug>/submit")
@require_role("student")
def submit_quiz(user, slug):
    """Score is calculated HERE from the stored answers, so it can't be faked."""
    answers = body().get("answers")
    conn = get_db()
    if conn.execute("SELECT 1 FROM courses WHERE slug = ?", (slug,)).fetchone() is None:
        return error("Course not found.", 404)
    if not is_enrolled(user["id"], slug):
        return error("You are not enrolled in this course.", 403)

    questions = conn.execute("SELECT id, answer FROM questions WHERE course_slug = ? ORDER BY id", (slug,)).fetchall()
    if (
        not isinstance(answers, list)
        or len(answers) != len(questions)
        or not all(a is None or (isinstance(a, int) and not isinstance(a, bool)) for a in answers)
    ):
        return error("The quiz changed while you were taking it. Please try again.", 409)

    score = sum(1 for q, a in zip(questions, answers) if a == q["answer"])
    with conn:
        conn.execute(
            "INSERT INTO results (id, user_id, course_slug, score, total, answers, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (new_id(), user["id"], slug, score, len(questions), json.dumps(answers), now_iso()),
        )
    return jsonify({"score": score, "total": len(questions)})


# -----------------------------------------------------------------------------
# Admin
# -----------------------------------------------------------------------------
@app.get("/api/admin/overview")
@require_role("admin")
def admin_overview(user):
    conn = get_db()
    per_course = []
    for c in courses_with_counts():
        enrolled = conn.execute("SELECT COUNT(*) FROM enrollments WHERE course_slug = ?", (c["slug"],)).fetchone()[0]
        rs = conn.execute("SELECT score, total FROM results WHERE course_slug = ?", (c["slug"],)).fetchall()
        avg = round(sum(pct(r["score"], r["total"]) for r in rs) / len(rs)) if rs else None
        per_course.append({**course_dict(c, c["question_count"]), "enrolled": enrolled, "attempts": len(rs), "average": avg})

    return jsonify(
        {
            "user": public_user(user),
            "stats": {
                "students": conn.execute("SELECT COUNT(*) FROM users WHERE role = 'student'").fetchone()[0],
                "courses": len(per_course),
                "questions": conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0],
                "attempts": conn.execute("SELECT COUNT(*) FROM results").fetchone()[0],
            },
            "courses": per_course,
        }
    )


@app.get("/api/admin/courses")
@require_role("admin")
def admin_courses(_user):
    """All courses, each with its full list of questions."""
    conn = get_db()
    courses = []
    for c in courses_with_counts():
        qs = conn.execute("SELECT * FROM questions WHERE course_slug = ? ORDER BY id", (c["slug"],)).fetchall()
        courses.append({**course_dict(c, c["question_count"]), "questions": [question_to_dict(q) for q in qs]})
    return jsonify({"courses": courses})


@app.post("/api/admin/courses")
@require_role("admin")
def create_course(_user):
    data = body()
    title = text(data, "title")
    description = text(data, "description")
    emoji = text(data, "emoji") or "📘"
    slug = slugify(title)
    if len(title) < 2 or not slug:
        return error("Please enter a course title.")

    conn = get_db()
    try:
        with conn:
            conn.execute(
                "INSERT INTO courses (slug, title, description, emoji, created_at) VALUES (?, ?, ?, ?, ?)",
                (slug, title, description, emoji, now_iso()),
            )
    except db.IntegrityError:
        return error(f'A course with the URL "/quiz/{slug}" already exists.', 409)
    return jsonify({"slug": slug, "success": f'Course "{title}" created. Now add some questions to it.'}), 201


@app.post("/api/admin/courses/<slug>/questions")
@require_role("admin")
def create_question(_user, slug):
    data = body()
    question = text(data, "question")
    explanation = text(data, "explanation") or None
    raw_options = data.get("options") if isinstance(data.get("options"), list) else []
    raw_options = [o.strip() if isinstance(o, str) else "" for o in raw_options[:4]]
    answer = data.get("answer")

    if not question:
        return error("Please enter the question text.")
    if len([o for o in raw_options if o]) < 2:
        return error("Please fill in at least two options.")
    if not isinstance(answer, int) or isinstance(answer, bool) or not (0 <= answer < len(raw_options)) or not raw_options[answer]:
        return error("Please mark which (filled-in) option is the correct answer.")

    # Drop empty options and work out where the correct one ends up.
    options = [o for o in raw_options if o]
    answer_index = len([o for o in raw_options[:answer] if o])

    conn = get_db()
    if conn.execute("SELECT 1 FROM courses WHERE slug = ?", (slug,)).fetchone() is None:
        return error("Course not found.", 404)
    with conn:
        conn.execute(
            "INSERT INTO questions (course_slug, question, options, answer, explanation) VALUES (?, ?, ?, ?, ?)",
            (slug, question, json.dumps(options), answer_index, explanation),
        )
    return jsonify({"success": "Question added."}), 201


@app.delete("/api/admin/questions/<int:question_id>")
@require_role("admin")
def delete_question(_user, question_id):
    conn = get_db()
    with conn:
        conn.execute("DELETE FROM questions WHERE id = ?", (question_id,))
    return jsonify({"ok": True})


@app.get("/api/admin/results/<slug>")
@require_role("admin")
def admin_results(_user, slug):
    conn = get_db()
    course = conn.execute("SELECT * FROM courses WHERE slug = ?", (slug,)).fetchone()
    if course is None:
        return error("Course not found.", 404)

    results = conn.execute(
        """SELECT r.*, u.name AS student_name FROM results r
           LEFT JOIN users u ON u.id = r.user_id
           WHERE r.course_slug = ? ORDER BY r.submitted_at DESC""",
        (slug,),
    ).fetchall()
    enrolled_ids = [r["user_id"] for r in conn.execute("SELECT user_id FROM enrollments WHERE course_slug = ?", (slug,))]

    # Everyone enrolled + anyone with results (even if they later unenrolled).
    student_ids = list(dict.fromkeys(enrolled_ids + [r["user_id"] for r in results]))
    students = []
    for sid in student_ids:
        u = conn.execute("SELECT name, email FROM users WHERE id = ?", (sid,)).fetchone()
        mine = [r for r in results if r["user_id"] == sid]  # newest first
        students.append(
            {
                "id": sid,
                "name": u["name"] if u else "Deleted user",
                "email": u["email"] if u else "—",
                "enrolled": sid in enrolled_ids,
                "attempts": len(mine),
                "best": max((pct(r["score"], r["total"]) for r in mine), default=None),
                "latest": {"score": mine[0]["score"], "total": mine[0]["total"]} if mine else None,
            }
        )

    average = round(sum(pct(r["score"], r["total"]) for r in results) / len(results)) if results else None
    return jsonify(
        {
            "course": course_dict(course),
            "summary": {"enrolled": len(enrolled_ids), "attempts": len(results), "average": average},
            "students": students,
            "attempts": [
                {
                    "id": r["id"],
                    "studentName": r["student_name"] or "Deleted user",
                    "score": r["score"],
                    "total": r["total"],
                    "percent": pct(r["score"], r["total"]),
                    "submittedAt": r["submitted_at"],
                }
                for r in results
            ],
        }
    )


# -----------------------------------------------------------------------------
# Production: serve the built React app (npm run build -> frontend/dist).
# Any non-API path returns index.html so React Router can handle it.
# -----------------------------------------------------------------------------
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def frontend(path):
    if path.startswith("api/"):
        return error("Not found.", 404)
    if not FRONTEND_DIST.exists():
        return "Frontend not built. Run `npm run dev` in ../frontend, or `npm run build` to serve it from here.", 404
    if path and (FRONTEND_DIST / path).is_file():
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, "index.html")


if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", 5000)), debug=os.environ.get("FLASK_DEBUG") == "1")
