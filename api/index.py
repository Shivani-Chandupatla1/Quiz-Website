# Vercel entry point. Vercel runs every Python file in api/ as a serverless
# function; vercel.json sends all /api/... requests here. The real app lives in
# backend/app.py, so add that folder to the import path and re-export `app`.
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app import app  # noqa: E402,F401
