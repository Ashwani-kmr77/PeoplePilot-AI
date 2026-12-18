# PeoplePilot AI — API Overview

Base URL: `http://localhost:5000/api`

All routes except health and auth register/login require `Authorization: Bearer <JWT>`.

## Authentication
- `POST /auth/register` — create an employee account.
- `POST /auth/login` — exchange email/password for a JWT.
- `GET /auth/me` — retrieve the current account.

## HR/Admin only
- `GET /dashboard/summary`
- `GET|POST /jobs`
- `PATCH /jobs/:id/status` — `Open`, `On hold`, `Closed`.
- `GET /candidates`
- `POST /candidates/upload` — multipart PDF field `resume`; optional `jobId`.
- `PATCH /candidates/:id/status` — status and optional reviewer notes.
- `GET|POST /employees`
- `GET /analytics/people`
- `GET|POST /workflows`
- `PATCH /workflows/:id/status` — `Pending`, `In progress`, `Completed`.
- `POST /workflows/interview-assist`

## Employee / HR/Admin
- `GET /leaves` — HR/Admin see the inbox; employees see their own requests.
- `GET /leaves/my` — always returns the current user's own leave history.
- `POST /leaves` — submit a leave request; initial status is Pending.
- `PATCH /leaves/:id/status` — HR/Admin only; accepts `Approved` or `Declined` and optional `reviewNote`. A decision can only be made while Pending.
- `GET /notifications` — pending leave review count and preview items for HR/Admin.
- `GET /learning/paths`, `POST /learning/path`, `POST /learning/quiz`.
- `GET /chat/history`, `POST /chat`, `DELETE /chat/history`.
- `GET /policies`.

## FastAPI
- All `/api/*` routes require the internal `X-AI-Service-Token` header; the Node backend adds it from `AI_SERVICE_TOKEN`.
- `GET /health`
- `POST /api/resume/parse`
- `POST /api/matching/score`
- `POST /api/learning/path`
- `POST /api/learning/quiz`
- `POST /api/chat`
- `POST /api/workflows/interview-assist`


## Policy knowledge base

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/policies/documents` | Authenticated | List real policy files available to RAG |
| GET | `/api/policies/documents/:filename` | Authenticated | Preview extracted policy text |
| POST | `/api/policies/documents` | HR/Admin | Upload `.pdf`, `.md`, or `.txt` policy file (10 MB maximum) using multipart field `document` |
| DELETE | `/api/policies/documents/:filename` | HR/Admin | Remove a policy from the knowledge base |

The Node API proxies these operations to FastAPI using the internal `AI_SERVICE_TOKEN`. Uploaded files are stored in `ai-service/knowledge_base`; local Docker Compose mounts this folder as a persistent bind mount. Text-based PDFs are supported. Scanned image-only PDFs are not OCR-processed.
