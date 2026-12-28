# EduGenie AI

EduGenie is a small AI-powered learning assistant. Students choose a subject, submit a question, and receive an explanation generated with the Google Gemini API.

## Features

- Responsive browser interface served by the FastAPI application.
- Subject-aware question prompts.
- Gemini-powered answers.
- Previous question and answer restored locally in the same browser.
- API health endpoint and interactive OpenAPI documentation.

## Architecture

```text
Browser
  |
  | same-origin HTTP request
  v
FastAPI (backend/app/main.py)
  |-- serves frontend/index.html
  |-- serves frontend assets at /static
  |-- validates /ask requests
  |
  v
Google Gemini API
```

The frontend calls the relative path `/ask`. It does not use localhost, so the same build works locally and on Render.

## Run locally

Requirements: Python 3.10+ and a Google Gemini API key.

1. Create and activate a virtual environment.
2. Install dependencies:

   ```bash
   python -m venv .venv
   # Windows PowerShell
   .venv\Scripts\Activate.ps1
   # macOS/Linux
   source .venv/bin/activate
   pip install -r backend/requirements.txt
   ```

3. Set the environment variable `GEMINI_API_KEY` (do not commit the key):

   ```bash
   # Windows PowerShell
   $env:GEMINI_API_KEY="your-api-key"
   # macOS/Linux
   export GEMINI_API_KEY="your-api-key"
   ```

4. Start the API from the repository root:

   ```bash
   uvicorn app.main:app --app-dir backend --reload
   ```

5. Open http://127.0.0.1:8000. API docs are at http://127.0.0.1:8000/docs.

## Deploy on Render

This repository includes a `render.yaml` Blueprint. In Render, create a new Blueprint deployment and select this repository. Add `GEMINI_API_KEY` as a secret environment variable when prompted. Render uses the health check at `/health`.

If configuring a Web Service manually:
- Build command: `pip install -r backend/requirements.txt`
- Start command: `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT`
- Environment variable: `GEMINI_API_KEY` (secret)

After deployment, the root URL serves the EduGenie website; `/docs` serves API documentation.

## API

### GET /health

Returns a lightweight health status without calling Gemini.

### GET /ask?question=...

Accepts a non-empty question of up to 4,000 characters.

Example response:

```json
{
  "model": "gemini-flash-latest",
  "question": "Explain recursion",
  "answer": "..."
}
```

The API key is read from the server environment and is never sent to the browser.

## Tests

Run from the repository root:

```bash
PYTHONPATH=backend pytest -q
```

## Security and limitations

- Never commit `.env`, API keys, or credentials.
- The browser stores the last question and answer in localStorage on that device. Do not use this feature for sensitive information on shared devices.
- The Gemini response is rendered as sanitized Markdown when the DOMPurify CDN script is available.
- The application currently provides question answering. Quiz generation, document summarization, authentication, and personalized learning-roadmap features are not implemented in this version.
- Gemini model availability and API quotas are controlled by Google and may change.
