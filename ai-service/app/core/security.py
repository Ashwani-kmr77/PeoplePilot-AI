import hmac
from fastapi import Header, HTTPException
from app.core.config import AI_SERVICE_TOKEN


def require_ai_service_token(x_ai_service_token: str | None = Header(default=None)) -> None:
    """Allow internal Node-to-AI calls only when the shared token matches."""
    if not AI_SERVICE_TOKEN or not x_ai_service_token or not hmac.compare_digest(x_ai_service_token, AI_SERVICE_TOKEN):
        raise HTTPException(status_code=401, detail='Valid internal AI service token required.')
