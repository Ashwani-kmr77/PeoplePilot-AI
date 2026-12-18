import os
from pathlib import Path
from dotenv import load_dotenv
ROOT_ENV = Path(__file__).resolve().parents[3] / '.env'
load_dotenv(ROOT_ENV)
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-3.5-flash-lite')
AI_SERVICE_TOKEN = os.getenv('AI_SERVICE_TOKEN', 'local-ai-service-token-change-before-deployment')
