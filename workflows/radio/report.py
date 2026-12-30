"""Package the small, verified receipts for file:// and the static site."""
import hashlib
import json
import sys
from pathlib import Path

def make_report(root):
    def parse(key):
        return json.loads((root / (key + ".json")).read_text("utf8"))
    log = parse("run")
    if "ended" not in log:
        raise ValueError("Incomplete run")
    for name, proof in log["files"].items():
        data = (root / name).read_bytes()
        if len(data) != proof["bytes"] or hashlib.sha256(data).hexdigest() != proof["sha256"]:
            raise ValueError("Delivery file changed: " + name)
    report = {"run": log, "geometry": parse("model/geometry"), "still": parse("model/render"),
              "plates": parse("social/plates/timings"), "draft": parse("draft"), "review": parse("review"),
              "post": parse("social/proof"), "kit": parse("kit/proof"), "facts": parse("facts"),
              "copy": (root / "social/copy.txt").read_text("utf8"),
              "invitation": (root / "kit/invitation.txt").read_text("utf8")}
    content = json.dumps(report, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    (root / "report.js").write_bytes(("globalThis.radioEvidence=" + content + ";\n").encode("utf8"))

if __name__ == "__main__":
    make_report(Path(sys.argv[1]))
