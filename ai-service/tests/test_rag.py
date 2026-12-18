import unittest
from app.services.rag import retrieve, _load_chunks, KB_DIR


class RagRetrievalTests(unittest.TestCase):
    def test_sick_leave_retrieves_leave_policy(self):
        results = retrieve('What is the sick leave process?')
        self.assertTrue(results)
        self.assertEqual(results[0]['source'], 'leave-policy.md')

    def test_remote_work_retrieves_remote_policy(self):
        results = retrieve('Can I work from home?')
        self.assertTrue(results)
        self.assertEqual(results[0]['source'], 'remote-work-policy.md')

    def test_code_of_conduct_retrieves_conduct_policy(self):
        results = retrieve('What is the code of conduct?')
        self.assertTrue(results)
        self.assertEqual(results[0]['source'], 'code-of-conduct.md')

    def test_unrelated_question_returns_no_policy(self):
        self.assertEqual(retrieve('What is the weather forecast for Mars?'), [])

    def test_sample_knowledge_base_contains_documents(self):
        self.assertTrue(KB_DIR.exists())
        names = {path.name for path in KB_DIR.glob('*') if path.is_file()}
        self.assertIn('leave-policy.md', names)
        self.assertIn('remote-work-policy.md', names)
        self.assertIn('code-of-conduct.md', names)

    def test_policy_chunks_include_source_documents(self):
        chunks = _load_chunks()
        sources = {chunk['source'] for chunk in chunks}
        self.assertIn('leave-policy.md', sources)
        self.assertIn('remote-work-policy.md', sources)
        self.assertIn('code-of-conduct.md', sources)


if __name__ == '__main__':
    unittest.main()
