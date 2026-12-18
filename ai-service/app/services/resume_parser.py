import json
from pypdf import PdfReader
from io import BytesIO
from app.core.gemini import generate_text
from app.services.ai_tasks import _json_from_model

PROMPT = """You are a resume information extraction assistant. Extract only information explicitly present in the supplied resume text.
Return ONLY valid JSON with this schema:
{"name":"string","email":"string","phone":"string","headline":"string","skills":["string"],"experienceYears":0,"education":"string","summary":"string"}
Rules: do not infer age, gender, religion, caste, race, marital status, disability, photo traits, or other protected traits. Use an empty string/list or 0 when unknown. experienceYears must be a number. Skills must be job-related technical or professional skills. Keep summary factual and concise.
RESUME TEXT:
"""

def extract_pdf_text(data: bytes) -> str:
    reader = PdfReader(BytesIO(data))
    text = '\n'.join(page.extract_text() or '' for page in reader.pages)
    return text[:30000].strip()

def parse_resume(data: bytes) -> dict:
    text = extract_pdf_text(data)
    if len(text) < 30:
        raise ValueError('No readable text found. Please upload a text-based PDF (not a scanned image).')
    raw = generate_text(PROMPT + text)
    try:
        profile = _json_from_model(raw)
    except (ValueError, json.JSONDecodeError) as exc:
        raise RuntimeError('Gemini returned an invalid resume extraction format. Please retry.') from exc
    experience_raw = profile.get('experienceYears') or 0
    try:
        experience_years = max(0, float(experience_raw))
    except (TypeError, ValueError):
        match = __import__('re').search(r'\d+(?:\.\d+)?', str(experience_raw))
        experience_years = float(match.group()) if match else 0
    return {
        'candidate': {
            'name': str(profile.get('name') or ''), 'email': str(profile.get('email') or ''),
            'phone': str(profile.get('phone') or ''), 'headline': str(profile.get('headline') or ''),
            'skills': [str(x) for x in profile.get('skills', []) if x],
            'experienceYears': experience_years,
            'education': str(profile.get('education') or ''), 'summary': str(profile.get('summary') or '')
        },
        'extractedText': text,
        'notes': ['Extraction is AI-assisted. Verify every field against the original resume before using it.']
    }
