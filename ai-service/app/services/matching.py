import re

def _normalise(value: str) -> str:
    return re.sub(r'[^a-z0-9+#.]', '', value.lower())

def score_candidate(candidate: dict, job: dict) -> dict:
    candidate_skills = {_normalise(str(x)) for x in candidate.get('skills', []) if x}
    required = {_normalise(str(x)) for x in job.get('requiredSkills', []) if x}
    overlap = sorted(candidate_skills & required)
    missing = sorted(required - candidate_skills)
    skill_score = (len(overlap) / len(required) * 85) if required else 70
    years = max(0, float(candidate.get('experienceYears') or 0))
    min_years = max(0, float(job.get('minExperience') or 0))
    experience_score = 15 if years >= min_years else (15 * years / min_years if min_years else 15)
    score = round(min(100, skill_score + experience_score))
    explanation = f"Matched {len(overlap)} of {len(required)} listed skills. "
    explanation += f"Relevant skill overlap: {', '.join(overlap) if overlap else 'none identified'}. "
    explanation += f"Skills to verify: {', '.join(missing) if missing else 'no listed gaps'}."
    return {'score': score, 'matchedSkills': overlap, 'missingSkills': missing, 'explanation': explanation}

def enrich_explanation(candidate: dict, job: dict, result: dict) -> str:
    try:
        from app.core.gemini import generate_text
        prompt = f"""Write a two-sentence, neutral HR review note based only on this transparent job-related comparison. Do not recommend automatic rejection or hiring. Mention evidence to verify in interview. Candidate skills: {candidate.get('skills', [])}; years: {candidate.get('experienceYears', 0)}. Job: {job.get('title')}; requirements: {job.get('requiredSkills', [])}; minimum years: {job.get('minExperience', 0)}. Calculated score: {result['score']}; matched: {result['matchedSkills']}; gaps: {result['missingSkills']}."""
        return generate_text(prompt)
    except Exception:
        return result['explanation']
