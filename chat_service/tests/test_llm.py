from fastapi.testclient import TestClient

from chat_service.app.main import app


def test_chat_endpoint_returns_reply():
    client = TestClient(app)
    response = client.post(
        "/chat",
        json={
            "user_id": 42,
            "message": "Мне приснился океан и я летала над ним",
            "profile": {"name": "Ирина", "birth_date": "1993-05-11"},
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert "reply" in body and len(body["reply"]) > 0
    assert body["stage"] in {"greeting", "exploration", "analysis", "closing"}
