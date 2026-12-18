# PeoplePilot AI — System Architecture

```mermaid
flowchart TD
  U[HR Admin / HR / Employee] --> R[React + Vite Frontend]
  R -->|JWT REST calls| N[Node.js + Express API]
  N --> M[(MongoDB Atlas)]
  N -->|Internal HTTP| P[Python FastAPI AI Service]
  P --> G[Google Gemini API]
  P --> K[Markdown / TXT Policy Knowledge Base]
  P --> X[PyPDF Resume Text Extraction]
  G --> P
  P --> N
  N --> R
  GH[GitHub Actions CI] -->|Checks| R
  GH -->|Checks| N
  GH -->|Python tests| P
  D[Docker Compose] -. local orchestration .-> R
  D -. local orchestration .-> N
  D -. local orchestration .-> P
```

## Responsibilities

- React renders role-aware dashboards, forms, charts and the policy chat widget.
- Node/Express is the system of record for authentication, authorization, validation and MongoDB writes.
- FastAPI provides resume extraction, matching explanations, Gemini learning/quiz/interview generation and policy RAG.
- MongoDB stores users, jobs, candidates, employees, leave requests, learning paths, conversations and workflows.
- GitHub Actions runs backend syntax, frontend build and Python unit checks.

This is the original single-workspace version. The multi-tenant variant is a separate upgrade and is not included in this archive.
