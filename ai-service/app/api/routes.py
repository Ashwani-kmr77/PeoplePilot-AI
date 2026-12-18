from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
import tempfile
from app.schemas.requests import MatchRequest, LearningRequest, QuizRequest, ChatRequest, InterviewAssistRequest
from app.services.resume_parser import parse_resume
from app.services.matching import score_candidate, enrich_explanation
from app.services.ai_tasks import learning_path, make_quiz, policy_answer, interview_assist
from app.core.gemini import gemini_ready
from app.core.security import require_ai_service_token
router = APIRouter(prefix='/api', dependencies=[Depends(require_ai_service_token)])


@router.post('/resume/parse')
async def resume_parse(file: UploadFile = File(...)):
    if file.content_type not in ('application/pdf', 'application/octet-stream') and not file.filename.lower().endswith('.pdf'):
        raise HTTPException(400, 'Upload a PDF resume.')
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(413, 'Resume file must be 5 MB or smaller.')
    try:
        return parse_resume(data)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc

@router.post('/matching/score')
async def matching_score(payload: MatchRequest):
    result = score_candidate(payload.candidate, payload.job)
    result['explanation'] = enrich_explanation(payload.candidate, payload.job, result)
    return result

@router.post('/learning/path')
async def learning(payload: LearningRequest):
    try: return learning_path(payload.targetRole, payload.currentSkills, payload.experienceLevel)
    except Exception as exc: raise HTTPException(502, str(exc)) from exc

@router.post('/learning/quiz')
async def quiz(payload: QuizRequest):
    try: return make_quiz(payload.topic, payload.difficulty)
    except Exception as exc: raise HTTPException(502, str(exc)) from exc

@router.post('/chat')
async def chat(payload: ChatRequest):
    try: return policy_answer(payload.message, [item.model_dump() for item in payload.history])
    except Exception as exc: raise HTTPException(502, str(exc)) from exc

@router.post('/workflows/interview-assist')
async def interview(payload: InterviewAssistRequest):
    try: return interview_assist(payload.role, payload.candidateName, payload.skills, payload.interviewStage)
    except Exception as exc: raise HTTPException(502, str(exc)) from exc
