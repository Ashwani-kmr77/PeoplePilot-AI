# Policy library: setup and troubleshooting

The HR Knowledge Base page now reads the real contents of `ai-service/knowledge_base`; its cards are no longer hard-coded in React.

## Starter files included

- `leave-policy.md`
- `remote-work-policy.md`
- `code-of-conduct.md`

These are illustrative sample policies. Replace or supplement them with approved company documents before relying on the assistant for real HR decisions.

## Supported document types

- Markdown (`.md`)
- Plain text (`.txt`)
- Text-based PDF (`.pdf`, up to 10 MB)

Scanned/image-only PDFs do not contain extractable text in this version and need OCR before upload.

## HR/Admin workflow

1. Open **HR Knowledge Base** while signed in as Admin or HR.
2. Confirm the three starter documents appear in **Available policy documents**.
3. Use **View document** to inspect the content actually stored in the AI service.
4. Use **Upload policy** to add a PDF, Markdown or TXT file.
5. Open the assistant and ask a question covered by that uploaded document. The assistant should cite the filename in its response.
6. Use the trash button to remove a test file. This action is restricted to Admin/HR.

Employees can view the policy library and use the chatbot, but cannot upload or delete policy files.

## Docker persistence

`docker-compose.yml` mounts:

```yaml
volumes:
  - ./ai-service/knowledge_base:/app/knowledge_base
```

This keeps locally uploaded policies in the project folder and available after the AI container is recreated. Keep a backup of company policy documents. For a cloud deployment, configure persistent storage on the AI service host; an ephemeral container filesystem can lose uploaded files on redeploy.

## If the library is empty

From the project root, run:

```bash
ls -la ai-service/knowledge_base
docker compose down
docker compose up --build
```

The directory should contain the three starter Markdown files. Check the AI container sees them:

```bash
docker compose exec ai-service sh -lc 'ls -la /app/knowledge_base'
```

Check the Node API while logged in (the frontend normally does this automatically):

```bash
curl http://localhost:5000/api/health
```

The document API itself requires a valid TalentPilot/PeoplePilot login token and is intentionally not exposed unauthenticated.
