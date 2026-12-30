"""Build three self-contained practice archives. Never edit the live tools."""
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from posixpath import dirname, join, normpath
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1] / "studio-examples"
TOOLS = {
    "menu": ("index.html", "menu.css", "menu.js", "art.js", "cover.png", "README.md"),
    "reconcile": ("index.html", "style.css", "app.js", "ledger.js", "cover.png", "README.md"),
    "media-kit": ("index.html", "style.css", "kit.js", "sample.pdf", "sample.zip", "README.md"),
}
PROJECT_LINK = re.compile(r'<a href="\.\./\.\./studio-projects\.html#[^"]+">[^<>]+</a>')
OLD_RUN = "在本机启动 AINav 8791 服务，安装 Chrome 和 Python 的 playwright 后执行 python studio-examples/qa/retest.py。"
NEW_RUN = "解压后从包根目录执行 python studio-examples/qa/retest.py。依赖、端口和报告更新方法见 README.md。"

# Only the archived runner gets its own short-lived, loopback-only static host.
# Keep the original probes and reporting logic unchanged.
LOCAL_HOST = '''    parser.add_argument("--port", type=int, default=0)
    args=parser.parse_args()
    from functools import partial
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    from threading import Thread
    class Host(ThreadingHTTPServer):
        allow_reuse_address=False
        allow_reuse_port=False
    class Static(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    with Host(("127.0.0.1",args.port), partial(Static,directory=str(HERE.parent))) as host:
        ORIGIN=f"http://127.0.0.1:{host.server_port}/"
        print("Local QA", ORIGIN)
        Thread(target=host.serve_forever,daemon=True).start()
        try:
'''


def offline_copy(path):
    if path.suffix not in (".py", ".html"):
        return path.read_bytes()
    source, count = PROJECT_LINK.subn("", path.read_text(encoding="utf-8"))
    if count != 1:
        raise ValueError(f"Unexpected project link in {path}")
    if path.parent.name == "qa":
        if OLD_RUN not in source:
            raise ValueError(f"Check the report instructions in {path}")
        source = source.replace(OLD_RUN, NEW_RUN)
    if path.name == "retest.py":
        source = source.replace('ORIGIN="http://127.0.0.1:8791/studio-examples/"', "")
        header, sep, checks = source.partition("    args=parser.parse_args()\n")
        if not sep or "with sync_playwright()" not in checks:
            raise ValueError("Inspect retest.py before adapting the runner")
        source = header + LOCAL_HOST + "".join("        " + line for line in checks.splitlines(True))
        source += "\n        finally:\n            host.shutdown()\n"
        compile(source, "retest.py", "exec")
    return source.encode("utf-8")


class Links(HTMLParser):
    def __init__(self, archive, member):
        super().__init__()
        self.archive, self.member = archive, member

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ("href", "src") and value and not value.startswith("#"):
                target = normpath(join(dirname(self.member), value.split("#")[0]))
                if target not in self.archive:
                    raise ValueError(f"{self.member}: unresolved {target}")


def archive(folder, files):
    output = BytesIO()
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as z:
        for member, body in sorted(files.items()):
            if member.endswith(".html"):
                Links(files, member).feed(body.decode("utf-8"))
            z.writestr(ZipInfo(member), body, compress_type=ZIP_DEFLATED)
    with ZipFile(output) as z:
        if z.testzip() or any(z.read(k) != v for k, v in files.items()):
            raise ValueError(f"Archive verification failed for {folder}")
    (ROOT / folder / "sample.zip").write_bytes(output.getvalue())
    print(folder, len(files), "files,", len(output.getvalue()), "bytes")


def main():
    qa = {"README.md": (ROOT / "qa/README.md").read_bytes()}
    for folder, names in TOOLS.items():
        files = {name: offline_copy(ROOT / folder / name) for name in names}
        if folder != "media-kit":
            archive(folder, files)
        for name, body in files.items():
            qa[f"studio-examples/{folder}/{name}"] = body
    for extra in ("qa/report.html", "qa/cover.png", "qa/retest.py", "radio-media/plates/cover.jpg"):
        qa[f"studio-examples/{extra}"] = offline_copy(ROOT / extra)
    archive("qa", qa)


if __name__ == "__main__":
    main()
