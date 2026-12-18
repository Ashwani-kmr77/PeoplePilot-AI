from google import genai
from .config import GEMINI_API_KEY, GEMINI_MODEL

_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

def gemini_ready() -> bool:
    return _client is not None

def generate_text(prompt: str) -> str:
    if _client is None:
        raise RuntimeError('GEMINI_API_KEY is not configured. Add your key to the root .env file.')
    response = _client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
    text = getattr(response, 'text', None)
    if not text:
        raise RuntimeError('Gemini returned an empty response. Please retry with a shorter prompt.')
    return text.strip()
