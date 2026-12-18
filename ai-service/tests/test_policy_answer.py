import unittest
from unittest.mock import patch
from app.services.ai_tasks import policy_answer


class PolicyAnswerTests(unittest.TestCase):
    def test_unrelated_question_is_not_sent_to_gemini(self):
        with patch('app.services.ai_tasks._generate_text', side_effect=AssertionError('Gemini should not be called')):
            result = policy_answer('What is the weather on Mars?')
        self.assertFalse(result['grounded'])
        self.assertEqual(result['sources'], [])
        self.assertIn('contact HR', result['answer'])

    def test_relevant_question_includes_policy_source_and_grounding(self):
        with patch('app.services.ai_tasks._generate_text', return_value='Follow the process in the leave policy.') as generate:
            result = policy_answer('What is the sick leave process?')
        self.assertTrue(result['grounded'])
        self.assertTrue(result['sources'])
        self.assertEqual(result['sources'][0]['file'], 'leave-policy.md')
        self.assertIn('RELEVANT POLICY PASSAGES', generate.call_args.args[0])


if __name__ == '__main__':
    unittest.main()
