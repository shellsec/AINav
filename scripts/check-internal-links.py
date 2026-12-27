"""Check local HTML references after building. Run python scripts/check-internal-links.py [site-directory]."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import os
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.anchors = set()
        self.links = []
        self.quota_titles = Counter()
        self.base = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "article" and "ft-card" in (attrs.get("class") or "").split():
            self.quota_titles[(attrs.get("data-title") or "").strip().lower()] += 1
        if attrs.get("id"):
            self.anchors.add(attrs["id"])
        if tag == "a" and attrs.get("name"):
            self.anchors.add(attrs["name"])
        if tag == "base" and self.base is None:
            self.base = attrs.get("href")
        elif tag != "base":
            for key in ("href", "src", "poster"):
                if attrs.get(key):
                    self.links.append((self.getpos()[0], attrs[key].strip()))


def site_files(root):
    # Compare URL paths as strings so Windows also catches case errors on Pages.
    for directory, folders, files in os.walk(root):
        folders[:] = [d for d in folders if not d.startswith((".", "_"))
                      and d not in ("node_modules", "AINav_art", "scripts")]
        for name in files:
            if not name.startswith((".", "_")):
                yield (Path(directory) / name).relative_to(root).as_posix()


def check(root):
    files = set(site_files(root))
    if "index.html" not in files:
        raise SystemExit(f"No index.html in {root}")
    cname = root / "CNAME"
    host = cname.read_text(encoding="utf-8-sig").strip().lower() if cname.exists() else "aiv123.com"
    pages = {}
    for name in sorted(files):
        if name.lower().endswith((".html", ".htm")):
            page = Page()
            page.feed((root / name).read_text(encoding="utf-8-sig"))
            page.close()
            pages[name] = page

    checked = errors = 0
    for name, page in pages.items():
        base = urljoin(f"https://{host}/{quote(name)}", page.base or "")
        for line, href in page.links:
            try:
                url = urlsplit(urljoin(base, href))
            except ValueError:
                print(f"{name}:{line}  invalid URL  {href}")
                errors += 1
                continue
            if url.scheme not in ("http", "https") or url.hostname not in (host, "www." + host):
                continue
            checked += 1
            path = unquote(url.path).lstrip("/")
            if not path or path.endswith("/"):
                path += "index.html"
            elif path not in files:
                if path + "/index.html" in files:
                    path += "/index.html"
                elif path + ".html" in files:
                    path += ".html"
            anchor = unquote(url.fragment.split(":~:", 1)[0])
            if path not in files:
                print(f"{name}:{line}  missing file  {href}")
            elif path == "free-tier.html" and "1" in parse_qs(url.query).get("exact", []):
                title = parse_qs(url.query).get("q", [""])[0].strip().lower()
                matches = pages[path].quota_titles[title]
                if matches == 1:
                    continue
                print(f"{name}:{line}  expected one quota match, found {matches}  {href}")
            elif (path in pages and anchor and anchor.lower() != "top"
                  and anchor not in pages[path].anchors):
                print(f"{name}:{line}  missing anchor  {href}")
            else:
                continue
            errors += 1

    print(f"{len(pages)} HTML pages, {checked} internal references, {errors} errors")
    return int(errors > 0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", nargs="?", type=Path, default=Path(__file__).resolve().parents[1])
    raise SystemExit(check(parser.parse_args().site.resolve()))
