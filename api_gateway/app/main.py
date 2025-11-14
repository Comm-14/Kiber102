from fastapi import FastAPI

app = FastAPI(title="API Gateway")

@app.get("/")
def health():
    return {"status": "api_gateway ok"}
