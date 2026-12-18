from datetime import datetime, timezone
from pathlib import Path
import re
import tempfile

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.core.security import require_ai_service_token
from app.services.rag import KB_DIR, extract_document_text, _sections_from_text

router = APIRouter(prefix='/api', dependencies=[Depends(require_ai_service_token)])
ALLOWED_POLICY_TYPES = {'.md', '.txt', '.pdf'}
MAX_POLICY_BYTES = 10 * 1024 * 1024


def _policy_path(filename: str) -> Path:
    # Only allow a single filename beneath knowledge_base; never accept path traversal.
    if not filename or '/' in filename or '\\' in filename or Path(filename).name != filename or Path(filename).suffix.lower() not in ALLOWED_POLICY_TYPES:
        raise HTTPException(400, 'Invalid policy document name.')
    path = (KB_DIR / filename).resolve()
    if path.parent != KB_DIR.resolve():
        raise HTTPException(400, 'Invalid policy document path.')
    return path


def _policy_title(path: Path, content: str) -> str:
    for line in content.splitlines():
        if line.strip().startswith('#'):
            return line.lstrip('#').strip()[:120]
    return path.stem.replace('-', ' ').replace('_', ' ').title()


@router.get('/policies/documents')
async def list_policy_documents():
    KB_DIR.mkdir(parents=True, exist_ok=True)
    documents = []
    for path in sorted(KB_DIR.iterdir()):
        if not path.is_file() or path.suffix.lower() not in ALLOWED_POLICY_TYPES or path.name.startswith('.'):
            continue
        try:
            content = extract_document_text(path)
            stat = path.stat()
        except (OSError, ValueError):
            continue
        documents.append({
            'filename': path.name,
            'title': _policy_title(path, content),
            'type': path.suffix.lower().lstrip('.').upper(),
            'sizeBytes': stat.st_size,
            'updatedAt': datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(),
            'sections': len(_sections_from_text(content)),
            'indexed': bool(content.strip())
        })
    return {'documents': documents, 'count': len(documents)}


@router.get('/policies/documents/{filename}')
async def get_policy_document(filename: str):
    path = _policy_path(filename)
    if not path.is_file():
        raise HTTPException(404, 'Policy document not found.')
    try:
        content = extract_document_text(path)
    except (OSError, ValueError) as exc:
        raise HTTPException(422, str(exc)) from exc
    if not content.strip():
        raise HTTPException(422, 'This document contains no extractable text.')
    return {'filename': path.name, 'title': _policy_title(path, content), 'content': content}


@router.post('/policies/documents')
async def upload_policy_document(file: UploadFile = File(...)):
    original_name = Path((file.filename or '').replace('\\', '/')).name
    suffix = Path(original_name).suffix.lower()
    if suffix not in ALLOWED_POLICY_TYPES:
        raise HTTPException(400, 'Upload a PDF, Markdown (.md), or text (.txt) policy document.')
    data = await file.read()
    if not data:
        raise HTTPException(400, 'The selected document is empty.')
    if len(data) > MAX_POLICY_BYTES:
        raise HTTPException(413, 'Policy documents must be 10 MB or smaller.')

    safe_stem = re.sub(r'[^A-Za-z0-9._-]+', '-', Path(original_name).stem).strip('._-')[:80] or 'company-policy'
    filename = f'{safe_stem}{suffix}'
    KB_DIR.mkdir(parents=True, exist_ok=True)
    target = KB_DIR / filename
    counter = 2
    while target.exists():
        filename = f'{safe_stem}-{counter}{suffix}'
        target = KB_DIR / filename
        counter += 1

    temp_path = None
    try:
        # Validate content before saving it. The temporary file is outside KB_DIR
        # so RAG cannot read a partially uploaded document.
        with tempfile.NamedTemporaryFile(prefix='peoplepilot-policy-', suffix=suffix, delete=False) as temp_file:
            temp_file.write(data)
            temp_path = Path(temp_file.name)
        content = extract_document_text(temp_path)
        if not content.strip():
            raise HTTPException(422, 'No readable text was found. Scanned image-only PDFs are not supported.')
        target.write_bytes(data)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422, f'Could not read the uploaded policy document: {exc}') from exc
    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)

    return {'message': 'Policy document uploaded and added to the RAG knowledge base.', 'document': {
        'filename': filename, 'title': _policy_title(target, content),
        'type': suffix.lstrip('.').upper(), 'sizeBytes': len(data),
        'sections': len(_sections_from_text(content)), 'indexed': True
    }}


@router.delete('/policies/documents/{filename}')
async def delete_policy_document(filename: str):
    path = _policy_path(filename)
    if not path.is_file():
        raise HTTPException(404, 'Policy document not found.')
    path.unlink()
    return {'message': f'{filename} removed from the policy knowledge base.'}
