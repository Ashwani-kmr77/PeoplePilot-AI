# PeoplePilot AI — Phased Feature Test Plan

Record the date, tester, account role, observed response, and result for each scenario. A test passes only when the UI result matches the API response and the expected record is persisted in MongoDB.

## Phase 1 — Startup and authentication

1. Start `docker compose up --build`; confirm frontend, Node API and FastAPI stay running.
2. Open `/api/health` and `/health`; both must return an `ok` status.
3. Open `/register`, create an employee test account, and confirm it lands in Employee Hub. Public registration must never allow a user to choose HR/Admin.
4. Sign in as demo admin and as demo employee; confirm role in the sidebar.
5. Submit an incorrect password; expect HTTP 401 and a friendly UI error.
6. Sign out and refresh; protected screens must redirect to login.
7. Sign in as employee and try `/recruitment` and `/people`; the app must redirect and the API must return HTTP 403 for restricted management routes.

## Phase 2 — Dashboard and global controls

1. As admin/HR, load dashboard cards, pipeline and recent candidates.
2. Create a candidate or job, return to the dashboard and refresh; counts must update.
3. Click the top-bar bell; pending leave count and request shortcuts must appear.
4. Search a candidate name from the top bar; Recruitment must open with the search applied.

## Phase 3 — Recruitment / ATS

1. Create a job with title, department, location, skills and minimum experience.
2. Change its status among Open, On hold and Closed; refresh and confirm persistence.
3. Upload a readable PDF resume without selecting a job; verify the extracted profile and human-review warning.
4. Upload a resume against an open job; confirm match score, matched/missing skills and explanation.
5. Search and filter candidates; open a profile; edit status and reviewer notes; refresh and verify persistence.
6. Upload a non-PDF and a PDF larger than 5 MB; expect clear validation errors.

## Phase 4 — Learning studio

1. Generate a four-week learning path from target role, skills and experience level.
2. Confirm the response includes summary, skill gaps, four weeks, tasks, deliverables and success metrics.
3. Refresh the page; confirm the saved path appears in Personal History.
4. Re-open a saved path.
5. Generate a five-question quiz; answer all questions, check the score and explanations; generate a second quiz.

## Phase 5 — People analytics

1. Confirm employee directory, department distribution and skill chart load.
2. Create an employee with name, role, department, location and comma-separated skills.
3. Confirm the record appears after refresh and charts update.
4. Search by employee name, role and skill.

## Phase 6 — Employee hub and leave approvals

1. Sign in as `employee@peoplepilot.demo` and submit a future-dated leave request.
2. Confirm it appears in that employee's Leave History as Pending.
3. Sign in as HR/admin and open People operations → Leave approvals.
4. Filter Pending; open the request; add an optional reviewer note; approve it.
5. Sign in as the employee again; refresh Employee Hub; confirm Approved and reviewer note.
6. Repeat with another request and Decline it.
7. Try changing an already-reviewed request; the API should return HTTP 409 rather than silently overwrite the decision.

## Phase 7 — Policy RAG assistant

1. Ask: “What is the sick leave process?”; expect a response sourced from `leave-policy.md`.
2. Ask: “Can I work from home?”; expect a response sourced from `remote-work-policy.md`.
3. Ask about the code of conduct; expect `code-of-conduct.md`.
4. Ask an unrelated question such as “What is the weather on Mars?”; expect a no-relevant-policy response with `grounded: false` and no fabricated source.
5. Ask a follow-up such as “What should I do first?”; verify conversation context is used to interpret the follow-up.
6. Refresh the page; chat history should load. Clear history; it should disappear from MongoDB and the UI.

## Phase 8 — Workflow studio

1. Create an interview or onboarding task with owner and due date.
2. Change status among Pending, In progress and Completed; refresh and verify.
3. Generate an interview brief for a role and job-related skills.
4. Confirm the brief includes agenda, five structured questions, evaluation areas and a fairness reminder.

## Phase 9 — Final integration and security

1. Check browser console and all service logs for uncaught errors.
2. Check that `.env` is ignored by Git and absent from tracked files.
3. Verify all management endpoints enforce Admin/HR roles.
4. Verify employee leave history is restricted to the current account.
5. Test responsive layout at desktop, tablet and mobile widths.
6. Record unresolved issues before deployment; do not use real candidate or employee data in this demo.


## Policy library verification

1. Sign in as HR/Admin and open HR Knowledge Base.
2. Confirm the three starter files appear: `leave-policy.md`, `remote-work-policy.md`, and `code-of-conduct.md`.
3. Open each file with View document and confirm the actual text loads.
4. Upload a text-based PDF, `.md`, or `.txt` policy file (10 MB max). Confirm the new file appears after upload.
5. Open the HR assistant and ask a question specific to the uploaded policy. Confirm that the response cites the uploaded filename.
6. Remove only a test document and confirm it disappears from the library and retrieval results.
7. Restart the containers and confirm uploaded files remain because the knowledge-base directory is bind-mounted.

If the library is empty, check that `ai-service/knowledge_base` exists in the project folder and that the `ai-service` Compose service mounts `./ai-service/knowledge_base:/app/knowledge_base`.
