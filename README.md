# 🧠 Quizz

A quiz app with student and admin accounts.

- **Frontend:** React (JavaScript) + React Router + Tailwind CSS, built with Vite (in `frontend/`)
- **Backend:** Python + Flask JSON API (in `backend/`)
- **Database:** SQLite locally (`backend/quizz.db`), Postgres in production (when `DATABASE_URL` is set). Tables are created and seeded automatically.

Students sign up, enroll in courses, take quizzes and see their results.
Admins create courses and questions and see course-wise results.

## Run it (development)

You need Python 3.10+ and Node.js 20+. Use two terminals.

**1. Backend** (http://localhost:5000)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env        # optional: set SECRET_KEY / admin login (macOS/Linux: cp)
python app.py
```

**2. Frontend** (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards every `/api/...` request to the Flask server.

Default admin login: `admin@quizz.com` / `admin123` (change it in `backend/.env` **before** the first run).

## Run it as one server (production-style)

```bash
cd frontend && npm run build      # creates frontend/dist
cd ../backend && python app.py    # Flask now serves the React app too
```

Open http://localhost:5000.

## Deploy to Vercel

Vercel serves the built React app from its CDN and runs the Flask API as a
serverless function (`api/index.py`, configured in `vercel.json`). Serverless
functions can't keep a SQLite file, so production uses **Postgres**.

1. **Push the project to GitHub**, then in Vercel choose **Add New → Project**
   and import the repository. Leave the Root Directory as the repo root:
   `vercel.json` already sets the install, build and output settings.
2. **Add a Postgres database.** In the Vercel project, open **Storage → Create
   Database → Neon** (free tier) and connect it to the project. That sets
   `DATABASE_URL` for you. Any other Postgres (e.g. Supabase) works too: paste
   its connection string as `DATABASE_URL`.
3. **Set environment variables** in **Settings → Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `SECRET_KEY` | output of `python -c "import secrets; print(secrets.token_hex(32))"` |
   | `ADMIN_EMAIL` | the admin's login email |
   | `ADMIN_PASSWORD` | a strong password (used only when the database is first created) |
   | `DATABASE_URL` | set automatically by Neon in step 2 |

   The backend refuses to start on Vercel if `SECRET_KEY`, `ADMIN_PASSWORD` or
   `DATABASE_URL` is missing, so a forgotten variable can't go live with
   insecure defaults.
4. **Deploy** (or redeploy if the first build ran before the variables were set).
   The first request creates the tables and seeds the admin and sample courses.

To deploy from the terminal instead: `npm i -g vercel`, then `vercel` (preview)
and `vercel --prod` from the repo root.

## Project layout

```
api/index.py          Vercel entry point: imports the Flask app from backend/
vercel.json           Vercel build settings and URL rewrites
requirements.txt      Python packages (Vercel installs this one)
backend/
  app.py              Flask app: all /api routes, auth, role checks
  db.py               Schema (SQLite or Postgres), connection helpers, first-run seeding
  seed_courses.json   Sample courses/questions loaded into a new database
  requirements.txt
frontend/
  src/main.jsx        Entry point
  src/App.jsx         Routes
  src/api.js          fetch() wrapper + useApi() hook
  src/auth.jsx        Current user context + route guards
  src/components/     Navbar, Quiz, QuestionCard, ...
  src/pages/          Home, Login, Signup, StudentDashboard, QuizPage, admin/...
```

## API

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/auth/me` | anyone |
| POST | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | anyone |
| GET | `/api/stats` | anyone |
| GET | `/api/student/dashboard` | student |
| POST | `/api/student/enroll`, `/api/student/unenroll` | student |
| GET | `/api/quiz/<slug>` | enrolled student |
| POST | `/api/quiz/<slug>/submit` | enrolled student |
| GET | `/api/admin/overview`, `/api/admin/courses`, `/api/admin/results/<slug>` | admin |
| POST | `/api/admin/courses`, `/api/admin/courses/<slug>/questions` | admin |
| DELETE | `/api/admin/questions/<id>` | admin |

## Notes

- Passwords are hashed with scrypt (werkzeug); the login cookie is signed with `SECRET_KEY` and is httpOnly.
- Quiz scores are calculated on the server, so students can't fake them.
- To reset all data, stop the backend and delete `backend/quizz.db`.
