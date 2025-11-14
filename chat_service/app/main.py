from fastapi import FastAPI

app = FastAPI(title='Chat Service')

@app.get('/')
def health():
    return {'status': 'chat_service ok'}
