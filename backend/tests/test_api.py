from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_home_serves_frontend():
    response = client.get("/")
    assert response.status_code == 200
    assert "EduGenie" in response.text
    assert "/static/style.css" in response.text


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_question_is_required():
    response = client.get("/ask")
    assert response.status_code == 422


def test_blank_question_is_rejected():
    response = client.get("/ask", params={"question": "   "})
    assert response.status_code == 422


def test_question_requires_configured_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = client.get("/ask", params={"question": "Explain recursion"})
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"]
