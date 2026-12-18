from pydantic import BaseModel, Field
from typing import Any, Literal

class CandidateProfile(BaseModel):
    name: str = ''
    email: str = ''
    phone: str = ''
    headline: str = ''
    skills: list[str] = Field(default_factory=list)
    experienceYears: float = 0
    education: str = ''
    summary: str = ''

class MatchRequest(BaseModel):
    candidate: dict[str, Any]
    job: dict[str, Any]

class LearningRequest(BaseModel):
    targetRole: str = 'Software Engineer'
    currentSkills: list[str] = Field(default_factory=list)
    experienceLevel: str = 'Beginner'

class QuizRequest(BaseModel):
    topic: str = 'Workplace communication'
    difficulty: str = 'Beginner'

class ChatHistoryItem(BaseModel):
    role: Literal['user', 'assistant']
    content: str = Field(min_length=1, max_length=4000)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatHistoryItem] = Field(default_factory=list, max_length=10)

class InterviewAssistRequest(BaseModel):
    role: str = 'Software Engineer'
    candidateName: str = 'Candidate'
    skills: list[str] = Field(default_factory=list)
    interviewStage: str = 'Technical'
