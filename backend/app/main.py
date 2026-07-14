from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException
from dotenv import load_dotenv
from google import genai
import os

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI(title="EduGenie API")
app = FastAPI(title="EduGenie API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "Welcome to EduGenie!"}


@app.get("/")
def home():
    return {"message": "Welcome to EduGenie!"}


@app.get("/ask")
def ask(question: str):
    models = [
        "gemini-2.0-flash",
        "gemini-flash-latest",
        "gemini-3.5-flash"
    ]

    for model_name in models:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=question
            )

            return {
                "model": model_name,
                "question": question,
                "answer": response.text
            }

        except Exception:
            continue

    raise HTTPException(
        status_code=503,
        detail="All Gemini models are currently busy. Try again later."
    )