# Minimal Dockerfile for api_gateway
FROM python:3.11-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["uvicorn", "api_gateway.app.main:app", "--host", "0.0.0.0"]
