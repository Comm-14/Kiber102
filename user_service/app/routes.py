from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from . import crud, models
from .db import get_session

router = APIRouter(tags=["users"])


@router.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/users", response_model=List[models.UserRead])
def list_users(
    limit: int = 100,
    db: Session = Depends(get_session),
) -> List[models.UserRead]:
    return list(crud.list_users(db, limit=limit))


@router.get("/users/{user_id}", response_model=models.UserRead)
def get_user(user_id: int, db: Session = Depends(get_session)) -> models.UserRead:
    user = crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.post("/auth/login", response_model=models.UserRead, status_code=status.HTTP_201_CREATED)
def login(payload: models.UserCreate, db: Session = Depends(get_session)) -> models.UserRead:
    return crud.upsert_user_by_phone(db, payload)


@router.get("/users/{user_id}/sessions", response_model=List[models.DreamSessionRead])
def get_user_sessions(
    user_id: int,
    limit: int = 20,
    db: Session = Depends(get_session),
) -> List[models.DreamSessionRead]:
    user = crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return crud.list_sessions(db, user_id=user_id, limit=limit)


@router.post(
    "/users/{user_id}/sessions",
    response_model=models.DreamSessionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    user_id: int,
    payload: models.DreamSessionCreate,
    db: Session = Depends(get_session),
) -> models.DreamSessionRead:
    user = crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return crud.create_session(db, user_id=user_id, payload=payload)
