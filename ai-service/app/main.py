from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router
from app.api.policy_documents import router as policy_documents_router
from app.core.gemini import gemini_ready
app = FastAPI(title='PeoplePilot AI Service', version='1.0.0', description='Gemini-powered HR intelligence service')
app.add_middleware(CORSMiddleware, allow_origins=['http://localhost:5173'], allow_credentials=False, allow_methods=['*'], allow_headers=['*'])
app.include_router(router)
app.include_router(policy_documents_router)
@app.get('/health')
def health():
    return {'status': 'ok', 'service': 'peoplepilot-ai', 'geminiConfigured': gemini_ready()}
