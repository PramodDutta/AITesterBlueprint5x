import json
import tempfile
import unittest
from pathlib import Path
from pydantic import ValidationError
from agent import ContentStrategy, PostOutput, editorial_checks, read_reference, save_output


def sample(**kwargs):
    data = dict(strategy=ContentStrategy(pattern="Industry reality check", audience="QA engineers", central_argument="Own quality", primary_emotion="Curiosity"), linkedin_post="A test can pass while the underlying product still has defects. " * 15 + "\n#QA", image_headline="Tests Passed. Product Broken.", image_prompt="Create an editorial square poster with the exact headline: Tests Passed. Product Broken. Use a cream background and a red bug.", alternative_hooks=["Can your tests catch a bug?", "A green report is not proof."], first_comment="Try intentionally breaking an assertion.", hashtags=["#QA"], needs_review=[])
    data.update(kwargs)
    return PostOutput(**data)


class OfflineTests(unittest.TestCase):
    def test_reference_exists(self):
        self.assertIn("Contrarian practitioner", read_reference())

    def test_schema_enforces_hooks(self):
        with self.assertRaises(ValidationError):
            sample(alternative_hooks=["Only one hook"])

    def test_schema_enforces_hashtags(self):
        with self.assertRaises(ValidationError):
            sample(hashtags=["not a tag"])

    def test_clean_output(self):
        self.assertEqual(editorial_checks(sample()), [])

    def test_flags(self):
        issues = editorial_checks(sample(hashtags=["#AI"], alternative_hooks=["same", "same"]))
        self.assertTrue(any("duplicated" in x for x in issues))
        self.assertTrue(any("differ" in x for x in issues))

    def test_save(self):
        with tempfile.TemporaryDirectory() as d:
            path = save_output("../../Example: QA", sample(), Path(d))
            self.assertEqual(path.parent, Path(d))
            self.assertEqual({f.name for f in path.iterdir()}, {"post.md", "post.json", "linkedin-post.txt", "image-prompt.txt"})
            data = json.loads((path / "post.json").read_text())
            self.assertEqual(data["hashtags"], ["#QA"])
            self.assertEqual(data["review_notes"], [])

if __name__ == "__main__":
    unittest.main()
