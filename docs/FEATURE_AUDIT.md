# Feature audit — source-level review

Audit basis: the original TalentFlow AI source archive supplied in this conversation. This revised source addresses the gaps listed below. A source change is not the same as a successful live test; see `PHASED_TEST_PLAN.md` for browser/API/database verification.

| Area | Original gap found | Revision |
|---|---|---|
| HR leave approvals | API supported approval but there was no HR approval screen | Added Leave Management page with filters, decision modal, reviewer note, reviewer identity and review timestamp |
| Employee leave history | HR/employee hub endpoint returned all records for HR while the screen labelled them as personal history | Added `/leaves/my`; Employee Hub now uses only the current user's requests |
| Leave workflow | No reviewer metadata or protection against changing a final decision | Added `reviewedBy`, `reviewedAt`, `reviewNote`; second decision returns 409 |
| Chat memory | Conversations were stored but not passed to the AI request | Backend sends recent history; frontend loads and clears history |
| RAG relevance | Basic any-overlap retrieval could select weak passages | Added BM25-style lexical ranking, term normalization, relevance threshold and explicit no-source fallback |
| RAG transparency | Sources were simple file references | Chat shows file and section, and displays whether answer is grounded |
| API authorization | Employee accounts could read several HR management endpoints | Restricted dashboard, jobs, candidates, employees, analytics and workflows to Admin/HR; Python AI endpoints require a shared server-to-server token |
| Job controls | Jobs could be created but their status could not be changed from UI | Added validated job status endpoint and UI selector |
| Candidate review | Basic status selection only; no profile details/reviewer notes in UI | Added candidate profile modal, notes and status save |
| People directory | Employee records were read-only in UI | Added employee creation form and refreshable analytics |
| Learning | Saved paths endpoint existed but UI did not display history | Added per-user saved path list and restore interaction |
| Workflows | UI toggled only Pending/Completed | Added full Pending/In progress/Completed status selector and due date |
| Top-bar controls | Search and bell were visual-only | Search routes to Recruitment/policy search; bell loads pending leave notifications |
| Branding and readability | Old brand name and multiple 9–11px text styles | Renamed app to PeoplePilot AI and added medium-size, colorful responsive typography/styles |

## Known constraints still requiring consideration

- The RAG retriever is BM25-style lexical retrieval, not vector embeddings. It is intentionally dependency-light and should not be described as semantic vector search.
- The uploaded PDF content is parsed in memory; the original app does not persist the source PDF binary for later download.
- Gemini calls require a configured, valid API key and model access; the local test suite cannot verify a real Gemini response without credentials.
- No automated email/calendar integration is present. Interview assistance creates a planning brief; it does not book a calendar slot or send an email.
- Employee records and employee login accounts are separate collections/entities in this original single-workspace version.
- The project is not yet multi-tenant. Use the separate multi-tenant project only after validating this original app.
- Production use needs stronger controls such as audit logs, malware scanning, object storage, AI-service authentication, rate limits for AI endpoints, privacy/retention review and security testing.
