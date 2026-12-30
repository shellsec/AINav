"""Offline checks with the two public citrus examples. No models or services."""
from contextlib import redirect_stdout
from copy import deepcopy
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import runpy
import stat
import sys
import tempfile
import unittest
from unittest.mock import patch
import warnings
from zipfile import ZipFile, ZipInfo


CLI = Path(__file__).resolve().with_name("verify-delivery.py")
EXAMPLES = CLI.parents[2] / "case-citrus"
BASE = EXAMPLES / "report.json"
ARCHIVE = EXAMPLES / "delivery.zip"
MOBIUS = EXAMPLES / "mobius-actual.json"
ALT = EXAMPLES / "mobius-delivery.zip"
module = runpy.run_path(str(CLI))
verify = module["verify"]


class Verify(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.report = self.root / "report.json"
        self.archive = self.root / "delivery.zip"
        self.row = json.loads(MOBIUS.read_text("utf-8-sig"))

    def check_row(self, row, archive=ALT):
        self.report.write_text(json.dumps(row), encoding="utf8")
        return verify(self.report, archive)

    def blocked(self, result):
        self.assertFalse(result["ok"])
        self.assertEqual(result["status"], "blocked")
        self.assertTrue(result["errors"])
        self.assertTrue(result["humanReviewRequired"])
        self.assertNotIn(str(self.root), str(result))

    def repack(self, name, replace=None, rename=None, link=False):
        # Even if the report was regenerated after changing the ZIP, the
        # whitelist and basic content checks must still reject an unsafe file.
        row = deepcopy(self.row)
        with ZipFile(ALT) as src, ZipFile(self.archive, "w") as dest:
            for entry in src.namelist():
                data = src.read(entry)
                info = ZipInfo(entry)
                if entry == name:
                    if rename:
                        info = ZipInfo(rename)
                    if link:
                        info.create_system = 3
                        info.external_attr = (stat.S_IFLNK | 0o777) << 16
                    if replace:
                        data = replace(data)
                        row["pack"]["files"][name] = sha256(data).hexdigest()
                dest.writestr(info, data)
        data = self.archive.read_bytes()
        row["pack"].update(sha256=sha256(data).hexdigest(), bytes=len(data))
        return self.check_row(row, self.archive)

    def test_baseline_and_mobius_always_need_manual_review(self):
        for report, archive, flag in [(BASE, ARCHIVE, "legacy_missing"), (MOBIUS, ALT, "verified")]:
            result = verify(report, archive)
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["status"], "machine_pass")
            self.assertEqual(result["decision"], flag)
            self.assertEqual(result["filesVerified"], 11)
            self.assertTrue(result["humanReviewRequired"])
            self.assertEqual(result["zipSha256"], sha256(archive.read_bytes()).hexdigest())
            self.assertEqual(result["reportSha256"], sha256(report.read_bytes()).hexdigest())

    def test_cli_json_and_exit_codes(self):
        for archive, code in [(ALT, 0), (ARCHIVE, 1)]:
            with patch.object(sys, "argv", [str(CLI), str(MOBIUS), str(archive), "--json"]), \
                    redirect_stdout(StringIO()) as output:
                self.assertEqual(module["main"](), code)
            self.assertEqual(json.loads(output.getvalue())["ok"], code == 0)

    def test_other_batch_has_same_files_but_different_zip(self):
        self.assertEqual(self.row["pack"]["files"], json.loads(BASE.read_text("utf-8-sig"))["pack"]["files"])
        self.blocked(verify(BASE, ALT))
        self.blocked(verify(MOBIUS, ARCHIVE))

    def test_tampering_and_bad_manifest(self):
        altered = bytearray(ALT.read_bytes())
        altered[100] ^= 1
        self.archive.write_bytes(altered)
        self.blocked(verify(MOBIUS, self.archive))
        self.row["pack"]["sha256"] = sha256(altered).hexdigest()
        self.blocked(self.check_row(self.row, self.archive))
        self.row = json.loads(MOBIUS.read_text("utf-8-sig"))
        for name, digest in [("voice.wav", "0"*64), ("copy.txt", "x"), ("../extra", "1"*64)]:
            row = deepcopy(self.row)
            row["pack"]["files"][name] = digest
            self.blocked(self.check_row(row))
        del self.row["pack"]["files"]["video.mp4"]
        self.blocked(self.check_row(self.row))

    def test_status_warnings_scope_and_decisions(self):
        for path, value in [
            ("status", "review"), ("active", "pack"), ("warnings", ["待审核"]), ("steps", []),
            ("plan.warnings", ["需复核"]), ("plan.scope.duration", 16), ("plan.price", 3990),
            ("plan.decision", None), ("decisionEngine", "qwen"), ("plan.decision.action", "review"),
            ("plan.decision.route", "shop"), ("plan.decision.reasons", ["需核对"]),
            ("plan.decision.checks.unverified", ["规格"]), ("plan.decision.score", 0.84),
            ("plan.decision.checks.extra", 0.5), ("plan.decision.checks.unsupported", True),
            ("plan.headline", "文案不一致"), ("pack.bytes", 1)
        ]:
            with self.subTest(field=path):
                row = deepcopy(self.row)
                *keys, field = path.split(".")
                parent = row
                for key in keys:
                    parent = parent[key]
                parent[field] = value
                self.blocked(self.check_row(row))

    def test_qwen_and_revised_copy_check(self):
        row = self.row
        row["decisionEngine"] = "qwen"
        decision = row["plan"]["decision"]
        decision.update(engine="Qwen3-0.6B Q8_0 · CPU + 规则", score=None)
        decision["checks"].update(extra=None, unsupported=False)
        self.assertTrue(self.check_row(row)["ok"])
        row["mode"] = "hybrid"
        row["plan"]["localCopy"] = "本地初稿"
        self.blocked(self.check_row(row))
        row["plan"]["revisedDecision"] = deepcopy(decision)
        self.assertTrue(self.check_row(row)["ok"])
        row["plan"]["revisedDecision"]["checks"]["unsupported"] = True
        self.blocked(self.check_row(row))

    def test_forbidden_paths_duplicates_links_and_trailing_bytes(self):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            for name in ["../quote.txt", "/quote.txt", "copy.txt"]:
                self.blocked(self.repack("quote.txt", rename=name))
        self.blocked(self.repack("copy.txt", link=True))
        data = ALT.read_bytes() + b"unexpected"
        self.archive.write_bytes(data)
        self.row["pack"].update(bytes=len(data), sha256=sha256(data).hexdigest())
        self.blocked(self.check_row(self.row, self.archive))

    def test_rehashed_but_wrong_contents(self):
        cases = [
            ("copy.txt", lambda data: data+b"\nextra"),
            ("quote.txt", lambda data: data.replace(b"399", b"3990")),
            ("captions.srt", lambda data: data.replace(b"00:00:00,", b"00:00:14,")),
            ("video.mp4", lambda data: b"fake"), ("voice.wav", lambda data: data[:-25]),
            ("photos/03.jpg", lambda data: data[:-3]),
        ]
        for name, replace in cases:
            with self.subTest(name=name):
                self.blocked(self.repack(name, replace))

    def test_invalid_files_and_json(self):
        self.blocked(verify(self.report, self.archive))
        for raw in (b"{}", b"[]", b"{", b"\xff", b'{"x":NaN}', b'{"x":1,"x":2}'):
            self.report.write_bytes(raw)
            self.blocked(verify(self.report, ALT))
        data = b"not a zip"
        self.archive.write_bytes(data)
        self.row["pack"].update(bytes=len(data), sha256=sha256(data).hexdigest())
        self.blocked(self.check_row(self.row, self.archive))


if __name__ == "__main__":
    unittest.main(verbosity=2)
