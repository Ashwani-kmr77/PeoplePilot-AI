# PeoplePilot AI — Intelligent People Operations

PeoplePilot AI is a full-stack HR operations portfolio application built with React, Node.js/Express, MongoDB, Python/FastAPI and Google's Gemini API. It combines an applicant-tracking workflow, employee self-service, learning support, workforce analytics, policy RAG and HR task management in one workspace.

> This is a portfolio MVP, not a production-certified HRIS. Use fictional/demo data until privacy, legal, security, retention, auditing, backup and access-control reviews are complete. AI outputs are assistive only: people must make and document employment decisions.

## What is included

- **Recruitment / ATS:** create and manage job openings, upload text-based PDF resumes, extract candidate information with Gemini, calculate a transparent skills-and-experience match score, and record human review status and notes.
- **Learning studio:** generate four-week learning paths, save them to the signed-in account, revisit past paths and generate five-question quizzes.
- **People analytics:** employee directory, employee record creation, department distribution and common skills charts.
- **Employee hub:** submit leave requests, see personal leave history and browse policy summaries.
- **Leave management:** HR/admin approval inbox with Pending, Approved and Declined filters, review notes and recorded reviewer/time.
- **Policy assistant (RAG):** dynamically lists the real files in `ai-service/knowledge_base`, previews Markdown/TXT/PDF documents, and lets HR/Admin upload or remove policies. The retriever indexes Markdown, TXT and text-based PDF documents, sends relevant passages and recent conversation context to Gemini, shows sources and declines to invent answers when no relevant passage is found.
- **Workflow studio:** create workflow tasks, update Pending/In progress/Completed status and generate structured interview planning briefs.
- **Notifications and search:** top-bar notification panel surfaces pending leave reviews; global search sends HR/admin to candidate search and employees to policy search.
- **Authentication and authorization:** employee self-registration, JWT sessions, bcrypt password hashes and role-restricted management APIs. Public registration always creates an Employee account; HR/Admin roles must be assigned by an administrator.

Deployment  LINK = https://people-pilot-ai.vercel.app/


## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Recharts, Lucide |
| Business API | Node.js 22, Express, Mongoose, JWT, bcrypt |
| AI service | Python 3.12, FastAPI, `google-genai`, PyPDF |
| Data | MongoDB Atlas |
| AI | Gemini API; model selected using `GEMINI_MODEL` |
| DevOps | Docker Compose, GitHub Actions |

## Requirements

- Docker Desktop with the WSL 2 backend on Windows, or Docker Engine + Compose on macOS/Linux.
- MongoDB Atlas URI (or a reachable MongoDB instance).
- Gemini API key from Google AI Studio for live Gemini features.
- Node.js 20+ and Python 3.11+ only if running the services without Docker.

## Configure local environment

From the project root:

```bash
cp .env.example .env
```

Open `.env` and set:

```dotenv
MONGO_URI=YOUR_MONGODB_CONNECTION_STRING
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
AI_SERVICE_TOKEN=YOUR_LONG_RANDOM_SHARED_SECRET
GEMINI_MODEL=gemini-3.5-flash-lite
```

Keep `.env` private. Do not commit it and do not expose secrets through Vite `VITE_` variables. For local Docker Compose, the same placeholder token is used by Node and FastAPI; before public deployment, set the same strong random `AI_SERVICE_TOKEN` in both Render services. The Gemini model is configurable; verify the model and quota available to your own Google AI Studio project.

## Run with Docker (recommended)

Start Docker Desktop, then from the project root:

```bash
docker compose up --build
```

Open:

- Employee registration: http://localhost:5173/register
- Frontend: http://localhost:5173
- Node API health: http://localhost:5000/api/health
- Python AI health: http://localhost:8000/health
- FastAPI docs: http://localhost:8000/docs

MongoDB is hosted by the MongoDB URI you configure; Compose does not start a local MongoDB container.

Stop services with:

```bash
docker compose down
```

## Demo accounts and seed data

The backend creates the following demo accounts if they do not already exist:

| Account | Email | Password | Role |
|---|---|---|---|
| Demo HR administrator | `admin@talentflow.demo` | `ChangeMe123!` | Admin |
| Demo employee | `employee@peoplepilot.demo` | `ChangeMe123!` | Employee |

Use the demo employee account to submit a leave request. Sign in as your HR/admin account and open **People operations → Leave approvals** to approve or decline it. Change demo passwords before exposing a deployment publicly. Seeded names and records are fictional.

Your own HR account created previously remains in the MongoDB database; its login is not recreated or reset by this project copy.

## Run without Docker

Run three terminals from the project root.

**Terminal 1 — backend (Git Bash):**

```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — AI service (Git Bash):**

```bash
cd ai-service
python -m venv .venv
source .venv/Scripts/activate  # Windows Git Bash
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 3 — frontend (Git Bash):**

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

The backend and AI service read the root `.env` in local development. The Vite app uses `VITE_API_URL` or defaults to `http://localhost:5000/api`.

## Main API routes

All endpoints except health and auth registration/login require `Authorization: Bearer <token>`.

| Method | Route | Purpose / access |
|---|---|---|
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/register` | Register an employee account |
| GET | `/api/auth/me` | Current user |
| GET | `/api/dashboard/summary` | Admin/HR dashboard metrics |
| GET/POST | `/api/jobs` | Admin/HR list and create jobs |
| PATCH | `/api/jobs/:id/status` | Admin/HR update job status |
| GET | `/api/candidates` | Admin/HR candidate list |
| POST | `/api/candidates/upload` | Admin/HR PDF parsing and matching |
| PATCH | `/api/candidates/:id/status` | Admin/HR candidate status and notes |
| GET/POST | `/api/employees` | Admin/HR employee directory and creation |
| GET | `/api/leaves` | Admin/HR all leave requests; employee's own requests |
| GET | `/api/leaves/my` | Current user's leave history |
| POST | `/api/leaves` | Submit a leave request |
| PATCH | `/api/leaves/:id/status` | Admin/HR approve or decline pending requests |
| GET | `/api/notifications` | Pending leave notification summary |
| GET/POST | `/api/learning/paths` | Current user's saved paths / generate a path (POST) |
| POST | `/api/learning/quiz` | Generate quiz |
| GET/POST/DELETE | `/api/chat/history`, `/api/chat` | Current-user conversation history and policy assistant |
| GET | `/api/analytics/people` | Admin/HR workforce analytics |
| GET/POST | `/api/workflows` | Admin/HR workflow list and creation |
| PATCH | `/api/workflows/:id/status` | Admin/HR update workflow status |
| POST | `/api/workflows/interview-assist` | AI interview-planning brief |

## RAG knowledge base

Add approved `.md` or `.txt` policy documents under `ai-service/knowledge_base/`. The current retriever uses lightweight BM25-style lexical ranking and a relevance threshold; it is not an embeddings/vector database. The chatbot provides source file/section references and returns an ungrounded fallback when no relevant document is found. Rebuild/restart the AI service after changing the knowledge-base files in Docker.

## Phased feature validation

Use `docs/PHASED_TEST_PLAN.md` and `docs/FEATURE_AUDIT.md` to validate each module. Do not mark a module as production-ready until its UI flow, API response, MongoDB persistence and role behavior have been tested.

## CI checks

GitHub Actions runs:

- Node backend syntax checks.
- Vite production build.
- Python unit tests for candidate matching and policy retrieval.

## Before production deployment

Set a strong `JWT_SECRET`, exact `CORS_ORIGIN`, HTTPS and internal AI-service authentication. Add audit logging, rate limits for AI endpoints, malware scanning and private object storage for uploaded resumes, data retention controls, backups, monitoring and a formal privacy/legal review. Ensure MongoDB uses least-privilege credentials. Do not use protected traits or AI outputs as the sole basis for employment decisions.
