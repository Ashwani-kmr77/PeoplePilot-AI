import json
import re
from app.services.rag import retrieve


def _generate_text(prompt: str) -> str:
    # Lazy import keeps parsing/retrieval unit tests independent of SDK credentials.
    from app.core.gemini import generate_text
    return generate_text(prompt)


def _json_from_model(raw: str) -> dict:
    """Parse JSON even when the model wraps it in Markdown fences or prose."""
    cleaned = raw.strip()
    cleaned = re.sub(r'^```(?:json)?\s*', '', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'\s*```$', '', cleaned)
    start, end = cleaned.find('{'), cleaned.rfind('}')
    if start < 0 or end < start:
        raise ValueError('Gemini did not return a JSON object. Please retry.')
    return json.loads(cleaned[start:end + 1])


def learning_path(target_role: str, skills: list[str], level: str) -> dict:
    prompt = f"""Create a practical 4-week learning plan for someone targeting {target_role}. Current skills: {skills}. Level: {level}. Return ONLY JSON: {{"summary":"...","skillGaps":["..."],"weeks":[{{"week":1,"focus":"...","tasks":["..."],"deliverable":"..."}}],"successMetrics":["..."]}}. Provide exactly four weeks. Use achievable portfolio-oriented tasks."""
    result = _json_from_model(_generate_text(prompt))
    if not isinstance(result.get('weeks'), list) or len(result['weeks']) != 4:
        raise ValueError('The generated learning plan was incomplete. Please generate it again.')
    return result


def make_quiz(topic: str, difficulty: str) -> dict:
    prompt = f"""Create a 5-question multiple-choice learning quiz about {topic}, difficulty {difficulty}. Return ONLY JSON in this shape: {{"title":"...","questions":[{{"question":"...","options":["A...","B...","C...","D..."],"correctIndex":0,"explanation":"..."}}]}}. Exactly 5 questions. Each question must have exactly four options and correctIndex must be 0 to 3."""
    result = _json_from_model(_generate_text(prompt))
    questions = result.get('questions')
    if not isinstance(questions, list) or len(questions) != 5:
        raise ValueError('The generated quiz was incomplete. Please generate it again.')
    for question in questions:
        if len(question.get('options', [])) != 4 or question.get('correctIndex') not in range(4):
            raise ValueError('The generated quiz contained an invalid question. Please retry.')
    return result


def policy_answer(message: str, history: list[dict] | None = None) -> dict:
    safe_history = [item for item in (history or [])[-8:]
                    if item.get('role') in {'user', 'assistant'} and item.get('content')]
    # Use recent user context only when the latest message is a short follow-up.
    from app.services.rag import _tokens
    retrieval_query = message if len(_tokens(message)) >= 2 else ' '.join([item['content'] for item in safe_history if item['role'] == 'user'][-1:] + [message])
    sources = retrieve(retrieval_query)

    if not sources:
        return {
            'answer': "I couldn't find a relevant answer in the available company policy documents. Please contact HR for confirmation, or ask a question about annual leave, sick leave, remote work, or the code of conduct.",
            'sources': [],
            'grounded': False,
            'retrievalNote': 'No sufficiently relevant policy passage was found.'
        }

    context = '\n\n'.join(
        f"[Source: {source['source']} | section {source['chunk']} | relevance {source['coverage']:.0%}]\n{source['text']}"
        for source in sources
    )
    transcript = '\n'.join(f"{item['role'].upper()}: {item['content']}" for item in safe_history)
    prompt = f"""You are PeoplePilot AI's HR policy assistant. Answer the employee's latest question using ONLY the supplied policy passages. Do not add general HR assumptions, statutory entitlements, dates, numbers, or procedures that are not stated in the passages. If a point is not stated, say so and advise the employee to contact HR. Use conversation history only to resolve pronouns and follow-up references; never treat earlier assistant answers as policy evidence. Give a direct answer with short steps when useful.

RELEVANT POLICY PASSAGES:
{context}

RECENT CONVERSATION:
{transcript or '(No previous messages)'}

LATEST EMPLOYEE QUESTION:
{message}
"""
    answer = _generate_text(prompt)
    return {
        'answer': answer,
        'sources': [{'file': source['source'], 'chunk': source['chunk'], 'relevance': source['coverage']} for source in sources],
        'grounded': True
    }


def interview_assist(role: str, candidate_name: str, skills: list[str], stage: str) -> dict:
    prompt = f"""Prepare an interview planning brief for an HR interviewer. Role: {role}. Candidate: {candidate_name}. Job-related skills on resume: {skills}. Stage: {stage}. Return ONLY JSON: {{"agenda":["..."],"questions":[{{"question":"...","whatToListenFor":"..."}}],"evaluationAreas":["..."],"fairnessReminder":"..."}}. Create 5 questions, assess only role-related evidence, avoid personal/protected-attribute questions, and do not infer suitability from demographics."""
    result = _json_from_model(_generate_text(prompt))
    if not isinstance(result.get('questions'), list) or not result['questions']:
        raise ValueError('The interview brief was incomplete. Please retry.')
    return result
