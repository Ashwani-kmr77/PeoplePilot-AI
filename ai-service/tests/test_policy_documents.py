import asyncio
import io
import unittest
from starlette.datastructures import UploadFile
from fastapi import HTTPException
from app.api.policy_documents import list_policy_documents, get_policy_document, upload_policy_document, delete_policy_document
from app.services.rag import KB_DIR


class PolicyDocumentLibraryTests(unittest.TestCase):
    def test_list_returns_real_seeded_documents(self):
        result = asyncio.run(list_policy_documents())
        names = {document["filename"] for document in result["documents"]}
        self.assertGreaterEqual(result["count"], 3)
        self.assertIn("leave-policy.md", names)
        self.assertIn("remote-work-policy.md", names)
        self.assertIn("code-of-conduct.md", names)

    def test_preview_returns_the_actual_policy_text(self):
        result = asyncio.run(get_policy_document("leave-policy.md"))
        self.assertIn("sick leave", result["content"].lower())
        self.assertEqual(result["filename"], "leave-policy.md")

    def test_upload_and_delete_text_policy(self):
        upload = UploadFile(filename="temporary-test-policy.txt", file=io.BytesIO(b"# Test policy\n\nEmployees should contact HR for approval."))
        created = asyncio.run(upload_policy_document(upload))
        filename = created["document"]["filename"]
        try:
            self.assertTrue((KB_DIR / filename).is_file())
            self.assertEqual(created["document"]["type"], "TXT")
            deleted = asyncio.run(delete_policy_document(filename))
            self.assertIn("removed", deleted["message"].lower())
            self.assertFalse((KB_DIR / filename).exists())
        finally:
            (KB_DIR / filename).unlink(missing_ok=True)

    def test_path_traversal_is_rejected(self):
        with self.assertRaises(HTTPException):
            asyncio.run(get_policy_document("../leave-policy.md"))


if __name__ == "__main__":
    unittest.main()
