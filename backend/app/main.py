import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from google import genai

load_dotenv()
logger = logging.getLogger("edugenie")

BASE_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(
    title="EduGenie API",
    description="An AI-powered learning assistant.",
    version="1.0.0",
)

# Serve the web app and API from the same Render service.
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
    """Lightweight health check that does not call the Gemini API."""
    return {"status": "ok"}


@app.get("/ask", tags=["learning"])
def ask(question: str = Query(..., min_length=1, max_length=4000)):
    """Answer a student's question using Google Gemini."""
    cleaned_question = question.strip()
    if not cleaned_question:
        raise HTTPException(status_code=422, detail="Question cannot be blank.")

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        logger.error("GEMINI_API_KEY is not configured.")
        raise HTTPException(
            status_code=503,
            detail="The AI service is not configured. Please try again later.",
        )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=cleaned_question,
        )
        answer = response.text
        if not answer:
            raise ValueError("Gemini returned an empty response.")
        return {"model": "gemini-flash-latest", "question": cleaned_question, "answer": answer}
    except Exception:
        logger.exception("Gemini request failed.")
        raise HTTPException(
            status_code=503,
            detail="EduGenie could not generate an answer right now. Please try again.",
        )
