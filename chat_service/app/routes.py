from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from .asr_tts import synthesize_speech, transcribe_audio
from .dependencies import get_interpreter, get_session_store

router = APIRouter()


class UserProfile(BaseModel):
    name: Optional[str] = None
    birth_date: Optional[str] = None


class ChatRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    message: str = Field(..., min_length=1, max_length=2000)
    profile: UserProfile = Field(default_factory=UserProfile)
    previous_sessions: List[dict] = Field(default_factory=list, description="История предыдущих сессий")
    session_count: int = Field(default=0, description="Количество предыдущих сессий")
    is_guest: bool = Field(default=False, description="Является ли пользователь гостем")


class ChatResponse(BaseModel):
    reply: str
    stage: str
    hint: str  # Подсказка для пользователя
    context: List[dict[str, str]]


class AsrRequest(BaseModel):
    audio_base64: str


class AsrResponse(BaseModel):
    text: str


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    lang: str = Field(default="ru", description="Язык синтеза (ru, en, и др.)")
    slow: bool = Field(default=False, description="Медленная речь")


class TtsResponse(BaseModel):
    audio_base64: str
    format: str = Field(default="mp3", description="Формат аудио")


class TransferHistoryRequest(BaseModel):
    from_user_id: int = Field(..., gt=0, description="ID гостевого пользователя")
    to_user_id: int = Field(..., gt=0, description="ID авторизованного пользователя")


class TransferHistoryResponse(BaseModel):
    transferred: bool
    history_count: int
    history: List[dict[str, str]] = Field(default_factory=list)


@router.post("/chat", response_model=ChatResponse)
def handle_chat(
    payload: ChatRequest,
    interpreter=Depends(get_interpreter),
    store=Depends(get_session_store),
) -> ChatResponse:
    user_id = str(payload.user_id)
    # Use a storage key that separates guest and authenticated user contexts to avoid collisions.
    storage_key = f"guest:{user_id}" if payload.is_guest else f"user:{user_id}"
    history = store.read(storage_key)
    
    reply, stage = interpreter.interpret(
        payload.profile.dict(),
        payload.message,
        history,
        previous_sessions=payload.previous_sessions,
        session_count=payload.session_count,
    )
    # Persist conversation under the storage_key (guest:<id> or user:<id>)
    store.append(storage_key, payload.message, reply)
    
    # Получаем hint для текущего этапа
    # Используем динамический менеджер, если доступен
    hint = "Расскажи о своем сне"
    if hasattr(interpreter.dialog_manager, 'analyze_user_intent'):
        # Динамический менеджер
        action = interpreter.dialog_manager.analyze_user_intent(
            payload.message, history, payload.previous_sessions or []
        )
        hint = interpreter.dialog_manager.get_dynamic_hint(action, history)
    elif hasattr(interpreter.dialog_manager, 'next_step'):
        # Обычный менеджер
        step = interpreter.dialog_manager.next_step(history, payload.message)
        hint = step.hint if hasattr(step, 'hint') else "Расскажи о своем сне"
    
    return ChatResponse(
        reply=reply,
        stage=stage,
        hint=hint,
        context=store.read(storage_key)
    )


@router.post("/asr", response_model=AsrResponse)
def handle_asr(payload: AsrRequest) -> AsrResponse:
    return AsrResponse(text=transcribe_audio(payload.audio_base64))


@router.post("/tts", response_model=TtsResponse)
def handle_tts(payload: TtsRequest) -> TtsResponse:
    """Синтезирует речь из текста."""
    audio_base64 = synthesize_speech(payload.text, lang=payload.lang, slow=payload.slow)
    return TtsResponse(audio_base64=audio_base64, format="mp3")


@router.post("/transfer-history", response_model=TransferHistoryResponse)
def transfer_history(
    payload: TransferHistoryRequest,
    store=Depends(get_session_store),
) -> TransferHistoryResponse:
    """Переносит историю диалога от гостевого пользователя к авторизованному."""
    from_user_id = str(payload.from_user_id)
    to_user_id = str(payload.to_user_id)
    
    history = store.transfer_history(from_user_id, to_user_id)
    
    return TransferHistoryResponse(
        transferred=len(history) > 0,
        history_count=len(history),
        history=history
    )
