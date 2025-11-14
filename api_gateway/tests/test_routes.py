from fastapi.testclient import TestClient
from httpx import Response
import respx

from api_gateway.app.main import app
from api_gateway.app.auth import create_access_token
from api_gateway.config import settings


client = TestClient(app)


@respx.mock
def test_login_passes_through_to_user_service():
    respx.post(f"{settings.user_service_url}/auth/login").mock(
        return_value=Response(201, json={"id": 1, "phone": "+7123", "name": "Test"})
    )
    response = client.post("/auth/login", json={"phone": "+7123"})
    assert response.status_code == 200
    assert "token" in response.json()


@respx.mock
def test_chat_flow_with_mocked_services():
    token = create_access_token(1)
    respx.get(f"{settings.user_service_url}/users/1").mock(
        return_value=Response(200, json={"id": 1, "name": "Иван", "birth_date": "1990-01-01"})
    )
    respx.post(f"{settings.chat_service_url}/chat").mock(
        return_value=Response(200, json={"reply": "Толкование", "stage": "analysis", "context": []})
    )
    respx.post(f"{settings.user_service_url}/users/1/sessions").mock(return_value=Response(201, json={}))
    response = client.post("/chat", headers={"Authorization": f"Bearer {token}"}, json={"message": "сон"})
    assert response.status_code == 200
    assert response.json()["reply"] == "Толкование"
