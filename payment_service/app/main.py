from __future__ import annotations

from fastapi import FastAPI

from .routes import router

app = FastAPI(title="Payment Service")
app.include_router(router)


@app.get("/")
def health() -> dict[str, str]:
    return {"status": "payment_service ok"}
