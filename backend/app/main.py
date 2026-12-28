import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from google import genai
from google.genai import types

load_dotenv()
logger = logging.getLogger("edugenie")

BASE_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIR = BASE_DIR / "frontend"
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
GEMINI_TIMEOUT_MS = 20_000

app = FastAPI(
    title="EduGenie API",
    description="An AI-powered learning assistant.",
    version="1.0.1",
)

if FRONTEND_DIR.is_dir():
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/", include_in_schema=False)
def home():
    index_file = FRONTEND_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {"message": "Welcome to EduGenie!", "docs": "/docs"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


@app.get("/ask", tags=["learning"])
def ask(question: str = Query(..., min_length=1, max_length=4000)):
    """Answer a student's question with a bounded Gemini request time."""
    cleaned_question = question.strip()
    if not cleaned_question:
        raise HTTPException(status_code=422, detail="Question cannot be blank.")

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        logger.error("GEMINI_API_KEY is not configured.")
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured. Add GEMINI_API_KEY in Render Environment settings.",
        )

    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=GEMINI_TIMEOUT_MS),
        )
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=cleaned_question,
        )
        answer = response.text
        if not answer:
            raise ValueError("Gemini returned an empty response.")
        return {"model": GEMINI_MODEL, "question": cleaned_question, "answer": answer}
    except Exception as exc:
        # Keep the full exception in Render logs, but return a safe and actionable message.
        logger.exception("Gemini request failed (%s).", type(exc).__name__)
        error_name = type(exc).__name__.lower()
        if "timeout" in error_name or "deadline" in error_name:
            detail = "Gemini took too long to respond. Please try again in a moment."
        elif "permission" in error_name or "unauthorized" in error_name:
            detail = "Gemini rejected the API key. Check GEMINI_API_KEY in Render."
        elif "resourceexhausted" in error_name or "quota" in str(exc).lower():
            detail = "Gemini API quota or rate limit reached. Please try again later."
        else:
            detail = "Gemini could not answer right now. Check the Render logs for the exact API error."
        raise HTTPException(status_code=503, detail=detail) from exc
