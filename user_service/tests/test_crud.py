from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from user_service.app import db
from user_service.app.main import app
from user_service.app.db import Base


def setup_module(_) -> None:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_session():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[db.get_session] = override_get_session


def test_login_and_session_creation():
    client = TestClient(app)
    resp = client.post(
        "/auth/login",
        json={"phone": "+79998887766", "name": "Алиса", "birth_date": "1995-08-15"},
    )
    assert resp.status_code == 201
    user = resp.json()
    session_resp = client.post(
        f"/users/{user['id']}/sessions",
        json={"message": "Приснился лес", "response": "Толкование", "mood": "analysis"},
    )
    assert session_resp.status_code == 201
    history = client.get(f"/users/{user['id']}/sessions").json()
    assert len(history) == 1
