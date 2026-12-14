import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("validate_docs", ROOT / "tools/script/docs/validate.py")
docs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(docs)

class DocumentationTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.api = self.root / docs.API
        self.api.mkdir(parents=True)
        (self.root / docs.GUIDES).mkdir()
        for name in ("README.md", "integration.md"):
            (self.api.parent / name).write_text("# Guide\n")
        self.source = "contracts/gno/example.gno"
        p = self.root / self.source
        p.parent.mkdir(parents=True)
        p.write_text("package example\nfunc Read(owner address) int { return 1 }\n")
        (self.api / "README.md").write_text("# API\n\n- [Example](example.md) — 1 exports\n\nTotal: 1 source exports.\n")
        self.page = self.api / "example.md"
        self.page.write_text("# Example\n\nSource: [example](../../../../contracts/gno/example.gno).\n\n"
            "- [Read](#read)\n\n## Read\n\n" + "~~~".replace("~", "\u0060") +
            "go\nfunc Read(owner address)int\n" + "~~~".replace("~", "\u0060") +
            "\n\n**Access:** Read.\n\n**Parameters and requirements:** owner.\n\n"
            "**Result and state effects:** int.\n\n**Failure and integration notes:** None.\n")
        self.inventory = {self.source: {"Read": "Read(owner address) int", "Other": "Other()"}}

    def check(self):
        with patch.object(docs, "MINIMUM", 1):
            return docs.validate(self.root, self.inventory, require_complete=False)

    def test_partial_coverage_and_formatting(self):
        documented, missing, links, errors = self.check()
        self.assertEqual(len(documented), 1)
        self.assertEqual(missing, {(self.source, "Other")})
        self.assertGreater(links, 0)
        self.assertEqual(errors, [])

    def test_full_coverage_required(self):
        with patch.object(docs, "MINIMUM", 1):
            self.assertTrue(any("full source coverage required" in e for e in docs.validate(self.root, self.inventory)[3]))

    def test_signature_drift(self):
        self.inventory[self.source]["Read"] = "Read(owner string) int"
        self.assertTrue(any("signature drift" in e for e in self.check()[3]))

    def test_complete_module(self):
        p = self.api / "README.md"
        p.write_text(p.read_text().replace("1 exports", "1 exports (complete source module)"))
        self.assertTrue(any("complete-module" in e for e in self.check()[3]))

    def test_broken_link_and_anchor(self):
        self.page.write_text(self.page.read_text() + "\n[Bad](missing.md) [Anchor](#unknown)\n")
        errors = self.check()[3]
        self.assertTrue(any("broken link" in e for e in errors))
        self.assertTrue(any("missing anchor" in e for e in errors))

    def test_duplicate_reference(self):
        p = self.api / "README.md"
        p.write_text(p.read_text().replace("Total: 1", "- [Duplicate](duplicate.md) — 1 exports\n\nTotal: 2"))
        (self.api / "duplicate.md").write_text(self.page.read_text())
        self.assertTrue(any("duplicate API reference" in e for e in self.check()[3]))

    def test_source_inventory_ignores_legacy_methods_and_tests(self):
        base = self.root / "contracts/gno"
        (base / "example.gno").write_text(
            'package example\n// func False() {}\nfunc Read(owner address) int { return 1 }\n'
            'func hidden() {}\ntype T struct{}\nfunc (T) Method() {}\n')
        (base / "example_test.gno").write_text("package example\nfunc TestFake() {}\n")
        (base / "legacy").mkdir()
        (base / "legacy/old.gno").write_text("package old\nfunc Old() {}\n")
        result = docs.inventory(self.root)
        self.assertEqual(set(result), {self.source})
        self.assertEqual(set(result[self.source]), {"Read"})

if __name__ == "__main__":
    unittest.main()
