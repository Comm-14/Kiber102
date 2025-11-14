from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from ..config import settings
from .auth import create_access_token
from .dependencies import get_current_user, get_http_client

router = APIRouter()


class LoginRequest(BaseModel):
    phone: str = Field(..., min_length=5)
    name: str | None = None
    birth_date: str | None = None


class LoginResponse(BaseModel):
    token: str
    user: Dict[str, Any]


class ChatGatewayRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class PaymentRequest(BaseModel):
    amount: float = Field(..., gt=0.0)
    description: str


class SpeechRequest(BaseModel):
    audio_base64: str


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    lang: str = Field(default="ru", description="Язык синтеза (ru, en, и др.)")
    slow: bool = Field(default=False, description="Медленная речь")


@router.post("/auth/login", response_model=LoginResponse)
async def login(payload: LoginRequest, client=Depends(get_http_client)) -> LoginResponse:
    base_url = str(settings.user_service_url).rstrip("/")
    resp = await client.post(f"{base_url}/auth/login", json=payload.dict())
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    user = resp.json()
    token = create_access_token(user["id"])
    return LoginResponse(token=token, user=user)


@router.post("/chat")
async def chat(
    payload: ChatGatewayRequest,
    client=Depends(get_http_client),
    current_user=Depends(get_current_user),
):
    user_id = current_user["id"]
    profile = {"name": current_user.get("name"), "birth_date": current_user.get("birth_date")}
    
    # Получаем историю предыдущих сессий для персонализации
    user_url = str(settings.user_service_url).rstrip("/")
    sessions_resp = await client.get(f"{user_url}/users/{user_id}/sessions", params={"limit": 10})
    previous_sessions = []
    session_count = 0
    if sessions_resp.status_code == 200:
        sessions_data = sessions_resp.json()
        session_count = len(sessions_data)
        # Преобразуем в формат для chat_service
        previous_sessions = [
            {
                "message": s.get("message", ""),
                "mood": s.get("mood", "unknown"),
                "created_at": s.get("created_at", ""),
            }
            for s in sessions_data
        ]
    
    chat_url = str(settings.chat_service_url).rstrip("/")
    chat_resp = await client.post(
        f"{chat_url}/chat",
        json={
            "user_id": user_id,
            "message": payload.message,
            "profile": profile,
            "previous_sessions": previous_sessions,
            "session_count": session_count,
        },
    )
    if chat_resp.status_code >= 400:
        raise HTTPException(status_code=chat_resp.status_code, detail=chat_resp.text)
    chat_data = chat_resp.json()
    
    # Сохраняем сессию
    await client.post(
        f"{user_url}/users/{user_id}/sessions",
        json={
            "message": payload.message,
            "response": chat_data["reply"],
            "mood": chat_data.get("stage", "analysis"),
        },
    )
    return chat_data


@router.get("/sessions")
async def sessions(
    limit: int = 20,
    client=Depends(get_http_client),
    current_user=Depends(get_current_user),
):
    user_url = str(settings.user_service_url).rstrip("/")
    resp = await client.get(
        f"{user_url}/users/{current_user['id']}/sessions", params={"limit": limit}
    )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    return resp.json()


@router.post("/payments")
async def create_payment(
    payload: PaymentRequest,
    client=Depends(get_http_client),
    current_user=Depends(get_current_user),
):
    payment_url = str(settings.payment_service_url).rstrip("/")
    resp = await client.post(
        f"{payment_url}/pay",
        json={"user_id": current_user["id"], **payload.dict()},
    )
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    return resp.json()


@router.post("/asr")
async def speech_to_text(payload: SpeechRequest, client=Depends(get_http_client)):
    chat_url = str(settings.chat_service_url).rstrip("/")
    resp = await client.post(f"{chat_url}/asr", json=payload.dict())
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    return resp.json()


@router.post("/tts")
async def text_to_speech(payload: TtsRequest, client=Depends(get_http_client)):
    chat_url = str(settings.chat_service_url).rstrip("/")
    resp = await client.post(f"{chat_url}/tts", json=payload.dict())
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    return resp.json()
