import unittest
from app.services.matching import score_candidate

class MatchingTests(unittest.TestCase):
    def test_exact_skills_score_higher_than_no_overlap(self):
        job = {'requiredSkills': ['Python', 'SQL'], 'minExperience': 2}
        strong = score_candidate({'skills': ['Python', 'SQL'], 'experienceYears': 2}, job)
        weak = score_candidate({'skills': ['Figma'], 'experienceYears': 0}, job)
        self.assertGreater(strong['score'], weak['score'])
        self.assertEqual(set(strong['matchedSkills']), {'python', 'sql'})

    def test_empty_requirements_has_defined_score(self):
        result = score_candidate({'skills': [], 'experienceYears': 0}, {'requiredSkills': [], 'minExperience': 0})
        self.assertEqual(result['score'], 85)

if __name__ == '__main__':
    unittest.main()
