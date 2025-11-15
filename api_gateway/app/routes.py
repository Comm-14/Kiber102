from __future__ import annotations

import logging
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from ..config import settings
from .auth import create_access_token
from .dependencies import get_current_user, get_current_user_optional, get_http_client

logger = logging.getLogger(__name__)

router = APIRouter()


class LoginRequest(BaseModel):
    phone: str = Field(..., min_length=5)
    name: str | None = None
    birth_date: str | None = None
    guest_session_id: str | None = Field(None, description="ID гостевой сессии для переноса истории")


class LoginResponse(BaseModel):
    token: str
    user: Dict[str, Any]


class ChatGatewayRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    guest_session_id: str | None = Field(None, description="ID гостевой сессии (для неавторизованных пользователей)")
    guest_profile: Dict[str, Any] | None = Field(None, description="Профиль гостя (имя, дата рождения)")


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
    resp = await client.post(f"{base_url}/auth/login", json={
        "phone": payload.phone,
        "name": payload.name,
        "birth_date": payload.birth_date
    })
    if resp.status_code >= 400:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)
    user = resp.json()
    user_id = user["id"]
    token = create_access_token(user_id)
    
    # Переносим гостевую историю, если она есть
    if payload.guest_session_id:
        guest_user_id = abs(hash(payload.guest_session_id)) % (10**9) + 1
        chat_url = str(settings.chat_service_url).rstrip("/")
        
        try:
            # Переносим историю из Redis
            transfer_resp = await client.post(
                f"{chat_url}/transfer-history",
                json={
                    "from_user_id": guest_user_id,
                    "to_user_id": user_id
                },
                timeout=10.0
            )
            
            # Если история была перенесена, сохраняем её в БД как сессии
            if transfer_resp.status_code == 200:
                transfer_data = transfer_resp.json()
                if transfer_data.get("transferred") and transfer_data.get("history"):
                    user_url = str(settings.user_service_url).rstrip("/")
                    # Сохраняем каждое сообщение из истории как сессию
                    # История в обратном порядке (новые первыми), поэтому переворачиваем
                    history_list = list(reversed(transfer_data["history"]))
                    
                    # Сохраняем все сессии, логируем ошибки, но не прерываем процесс
                    for idx, entry in enumerate(history_list):
                        if not isinstance(entry, dict):
                            continue
                        
                        user_msg = entry.get("user", "")
                        bot_msg = entry.get("bot", "")
                        
                        if not user_msg or not bot_msg:
                            continue
                        
                        # Определяем этап на основе позиции в истории
                        if idx == 0:
                            stage = "greeting"
                        elif idx < 2:
                            stage = "exploration"
                        else:
                            stage = "analysis"
                        
                        try:
                            await client.post(
                                f"{user_url}/users/{user_id}/sessions",
                                json={
                                    "message": user_msg,
                                    "response": bot_msg,
                                    "mood": stage,
                                },
                                timeout=5.0
                            )
                        except Exception as e:
                            logger.error(f"Failed to save session {idx} for user {user_id}: {e}")
                            # Продолжаем сохранение остальных сессий
        except Exception as e:
            logger.error(f"Failed to transfer guest history for user {user_id}: {e}")
            # Продолжаем логин даже если перенос истории не удался
    
    return LoginResponse(token=token, user=user)


@router.post("/chat")
async def chat(
    payload: ChatGatewayRequest,
    client=Depends(get_http_client),
    current_user=Depends(get_current_user_optional),
):
    # Определяем, авторизован ли пользователь или это гость
    # Если нет токена авторизации, это гость
    is_guest = current_user is None
    
    if is_guest:
        # Гостевой режим
        guest_session_id = payload.guest_session_id or "guest_anonymous"
        profile = payload.guest_profile or {}
        # Генерируем числовой ID из session_id (используем abs для избежания отрицательных чисел)
        user_id = abs(hash(guest_session_id)) % (10**9) + 1  # +1 чтобы гарантировать > 0
        
        # Для гостей нет истории предыдущих сессий
        previous_sessions = []
        session_count = 0
    else:
        # Авторизованный пользователь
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
            "is_guest": is_guest,
        },
    )
    if chat_resp.status_code >= 400:
        raise HTTPException(status_code=chat_resp.status_code, detail=chat_resp.text)
    chat_data = chat_resp.json()
    
    # Сохраняем сессию только для авторизованных пользователей
    if not is_guest:
        user_url = str(settings.user_service_url).rstrip("/")
        await client.post(
            f"{user_url}/users/{user_id}/sessions",
            json={
                "message": payload.message,
                "response": chat_data["reply"],
                "mood": chat_data.get("stage", "analysis"),
            },
        )
    
    # Добавляем флаг, что это гостевая сессия и нужно предложить регистрацию
    if is_guest:
        chat_data["is_guest"] = True
        chat_data["suggest_registration"] = chat_data.get("stage") == "analysis"  # Предлагаем после анализа
    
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
