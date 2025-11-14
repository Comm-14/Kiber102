from __future__ import annotations

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from .integration import create_payment_payload, mark_payment_paid

router = APIRouter()


class PayRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    amount: float = Field(..., gt=0.0)
    description: str = Field(..., min_length=3, max_length=255)


class PayResponse(BaseModel):
    invoice_id: str
    payment_url: str


@router.post("/pay", response_model=PayResponse)
def pay(payload: PayRequest) -> PayResponse:
    data = create_payment_payload(payload.amount, payload.description, payload.user_id)
    return PayResponse(**data)


class CallbackRequest(BaseModel):
    invoice_id: str


@router.post("/callback")
def callback(payload: CallbackRequest) -> dict:
    payment = mark_payment_paid(payload.invoice_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="invoice not found")
    return {"status": "ok", "invoice_id": payload.invoice_id}
