"""Regenerate only the local demonstration CSV files, report and ZIP. No dependencies."""
import csv
import io
import json
from pathlib import Path
import subprocess
import zipfile


HERE = Path(__file__).resolve().parent
FIELDS = ("sku", "name", "cents", "period")
SHEETS = ("catalog", "before", "after", "blocked")


def run_js(code, sheets=None):
    result = subprocess.run(
        ["node", "-e", code], cwd=HERE, check=True, capture_output=True,
        input=json.dumps(sheets, ensure_ascii=False).encode("utf-8")
    )
    return json.loads(result.stdout)


def build():
    sheets = run_js("""
        const {catalog, boards} = require('./compare.js');
        process.stdout.write(JSON.stringify({catalog, ...boards}));
    """)
    files = {}
    restored = {}
    for key in SHEETS:
        text = io.StringIO(newline="")
        writer = csv.DictWriter(text, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(sheets[key])
        data = text.getvalue().encode("utf-8-sig")
        files[key + ".csv"] = data
        records = list(csv.DictReader(io.StringIO(data.decode("utf-8-sig"))))
        restored[key] = [dict(row, cents=int(row["cents"])) for row in records]
    if restored != sheets:
        raise ValueError("CSV roundtrip changed the fixture")

    report = run_js("""
        const {compare} = require('./compare.js');
        const {catalog, ...boards} = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
        const results = Object.entries(boards).map(([key, board]) => [key, compare(catalog, board)]);
        process.stdout.write(JSON.stringify(Object.fromEntries(results)));
    """, restored)
    for case, result in report.items():
        print(case, result["status"], len(result["rows"]), result["expectedTotal"], result["actualTotal"])
    files["results.json"] = (json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode()
    for name, data in files.items():
        (HERE / name).write_bytes(data)
    for name in ["README.md", "compare.js", "build.py"]:
        files[name] = (HERE / name).read_bytes()
    archive = HERE / "sample.zip"
    with zipfile.ZipFile(archive, "w") as z:
        for name, data in files.items():
            z.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as z:
        if set(z.namelist()) != set(files) or any(z.read(name) != (HERE / name).read_bytes() for name in files):
            raise ValueError("Archive verification failed")
    print(len(files), "verified files")


if __name__ == "__main__":
    build()
