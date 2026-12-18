# PeoplePilot AI — Database Schema

- **User:** name, unique email, bcrypt password hash, role (`admin`, `hr`, `employee`), department and active flag.
- **Job:** title, department, location, employment type, description, required skills, minimum experience, status and creator.
- **Candidate:** extracted contact/profile data, professional skills, experience, education, summary, resume filename/text, linked job, match score/explanation, review status and reviewer notes.
- **Employee:** name, email, job title, department, location, skills, manager, joining date and employment status.
- **Leave:** employee user reference, employee name, leave type, date range, reason, status, reviewer user reference, review timestamp and reviewer note.
- **LearningPath:** user reference, target role, current skills and generated plan payload.
- **Conversation:** user reference and ordered user/assistant messages for policy chat history.
- **Workflow:** title, type, description, due date, owner, status and creator.

The original archive uses one shared company database/workspace. It is not tenant-isolated; do not treat it as a multi-company SaaS deployment.
