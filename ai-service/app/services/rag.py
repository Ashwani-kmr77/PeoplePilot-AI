"""Small, dependency-free BM25-style policy retriever for the demo knowledge base.

This is lexical retrieval rather than embedding/vector search. The API returns
source references and refuses to invent an answer when no paragraph is relevant.
"""
from pathlib import Path
import math
import re


KB_DIR = Path(__file__).resolve().parents[2] / 'knowledge_base'
STOP_WORDS = {
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'can', 'do', 'does', 'for', 'from',
    'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'our', 'please',
    'the', 'this', 'to', 'we', 'what', 'when', 'where', 'which', 'who', 'with',
    'would', 'you', 'your', 'about', 'tell', 'explain', 'company', 'policy'
}


def _normalise_token(token: str) -> str:
    aliases = {'holidays': 'leave', 'vacation': 'leave', 'vacations': 'leave', 'wfh': 'remote', 'home': 'remote', 'hybrid': 'remote'}
    if token in aliases:
        return aliases[token]
    if token.endswith('ies') and len(token) > 4:
        return token[:-3] + 'y'
    if token.endswith('s') and len(token) > 4 and not token.endswith('ss'):
        return token[:-1]
    return token


def _tokens(text: str) -> list[str]:
    raw = [token for token in re.findall(r'[a-zA-Z0-9+#.]+', text.lower()) if len(token) > 2 and token not in STOP_WORDS]
    return [_normalise_token(token) for token in raw]


def extract_document_text(path: Path) -> str:
    """Read Markdown, text, or PDF policy content as plain text."""
    suffix = path.suffix.lower()
    if suffix in {'.md', '.txt'}:
        return path.read_text(encoding='utf-8', errors='replace')
    if suffix == '.pdf':
        try:
            from pypdf import PdfReader
            reader = PdfReader(str(path))
            return "\n\n".join((page.extract_text() or '') for page in reader.pages).strip()
        except Exception as exc:
            raise ValueError(f'Could not read PDF policy document {path.name}: {exc}') from exc
    return ''


def _sections_from_text(content: str) -> list[tuple[str, str]]:
    sections = []
    current_heading = ''
    current_lines = []
    for line in content.splitlines():
        if line.startswith('#'):
            if current_lines:
                sections.append((current_heading, '\n'.join(current_lines).strip()))
                current_lines = []
            current_heading = line.lstrip('#').strip()
        elif line.strip():
            current_lines.append(line.strip())
        elif current_lines:
            sections.append((current_heading, '\n'.join(current_lines).strip()))
            current_lines = []
    if current_lines:
        sections.append((current_heading, '\n'.join(current_lines).strip()))
    if not sections and content.strip():
        sections.append(('', content.strip()))
    return sections


def _load_chunks() -> list[dict]:
    chunks = []
    if not KB_DIR.exists():
        return chunks
    for path in sorted(KB_DIR.rglob('*')):
        if path.suffix.lower() not in {'.md', '.txt', '.pdf'} or not path.is_file():
            continue
        try:
            content = extract_document_text(path)
        except (OSError, ValueError):
            continue
        for index, (heading, body) in enumerate(_sections_from_text(content), start=1):
            text = f'{heading}\n{body}'.strip() if heading else body
            if text:
                chunks.append({'source': path.name, 'chunk': index, 'text': text[:5000]})
    return chunks


def retrieve(query: str, top_k: int = 4, min_coverage: float = 0.28) -> list[dict]:
    query_terms = list(dict.fromkeys(_tokens(query)))
    if not query_terms:
        return []
    chunks = _load_chunks()
    if not chunks:
        return []

    tokenized = [_tokens(chunk['text']) for chunk in chunks]
    document_frequency = {term: sum(term in set(doc) for doc in tokenized) for term in query_terms}
    average_length = sum(len(doc) for doc in tokenized) / max(1, len(tokenized))
    total_docs = len(tokenized)
    ranked = []

    for chunk, tokens in zip(chunks, tokenized):
        token_set = set(tokens)
        matched = [term for term in query_terms if term in token_set]
        coverage = len(matched) / len(query_terms)
        if not matched or coverage < min_coverage:
            continue
        score = 0.0
        frequencies = {term: tokens.count(term) for term in matched}
        for term in matched:
            df = document_frequency[term]
            inverse_frequency = math.log(1 + (total_docs - df + 0.5) / (df + 0.5))
            frequency = frequencies[term]
            denominator = frequency + 1.2 * (1 - 0.75 + 0.75 * len(tokens) / max(1, average_length))
            score += inverse_frequency * (frequency * 2.2 / denominator)
        ranked.append((score, coverage, chunk))

    ranked.sort(key=lambda row: (row[0], row[1]), reverse=True)
    results = []
    for score, coverage, chunk in ranked[:top_k]:
        results.append({**chunk, 'score': round(score, 4), 'coverage': round(coverage, 3)})
    return results
